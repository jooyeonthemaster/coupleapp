// ============================================================================
// RevenueCat Webhook Edge Function
// Processes subscription lifecycle events from RevenueCat.
//
// POST /revenuecat-webhook
// Headers: x-revenuecat-webhook-auth
// Body: RevenueCat webhook event payload
// Returns: { success: true }
// ============================================================================

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.3';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';

/**
 * RevenueCat event types we handle:
 * - INITIAL_PURCHASE: New subscription started
 * - RENEWAL: Subscription renewed
 * - CANCELLATION: User cancelled (still active until expiry)
 * - EXPIRATION: Subscription expired
 * - BILLING_ISSUE: Payment failed
 * - PRODUCT_CHANGE: User changed plans
 * - UNCANCELLATION: User re-enabled auto-renew
 * - SUBSCRIBER_ALIAS: User ID mapping
 */

interface RevenueCatEvent {
  type: string;
  id: string;
  event_timestamp_ms: number;
  app_user_id: string;
  aliases?: string[];
  original_app_user_id: string;
  product_id: string;
  entitlement_ids?: string[];
  period_type: string;
  purchased_at_ms: number;
  expiration_at_ms: number | null;
  store: string;
  environment: string;
  is_trial_period: boolean;
  cancellation_reason?: string;
  price_in_purchased_currency?: number;
  currency?: string;
  transaction_id?: string;
  original_transaction_id?: string;
  new_product_id?: string;
}

interface RevenueCatWebhookPayload {
  api_version: string;
  event: RevenueCatEvent;
}

// Map RevenueCat event types to subscription statuses
const EVENT_STATUS_MAP: Record<string, string> = {
  INITIAL_PURCHASE: 'active',
  RENEWAL: 'active',
  CANCELLATION: 'cancelled',
  EXPIRATION: 'expired',
  BILLING_ISSUE: 'grace_period',
  PRODUCT_CHANGE: 'active',
  UNCANCELLATION: 'active',
};

// Map RevenueCat store names to our platform enum
const STORE_PLATFORM_MAP: Record<string, string> = {
  APP_STORE: 'ios',
  PLAY_STORE: 'android',
  STRIPE: 'web',
  AMAZON: 'android',
  MAC_APP_STORE: 'ios',
  PROMOTIONAL: 'web',
};

serve(async (req: Request) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    // Verify webhook signature
    const webhookSecret = Deno.env.get('REVENUECAT_WEBHOOK_SECRET');
    if (!webhookSecret) {
      console.error('REVENUECAT_WEBHOOK_SECRET not configured');
      return errorResponse('Server configuration error', 500);
    }

    const authHeader = req.headers.get('x-revenuecat-webhook-auth');
    if (!authHeader || authHeader !== webhookSecret) {
      console.warn('Invalid webhook auth header');
      return errorResponse('Unauthorized', 401);
    }

    // Parse the webhook payload
    const payload: RevenueCatWebhookPayload = await req.json();
    const event = payload.event;

    if (!event || !event.type) {
      return errorResponse('Invalid webhook payload: missing event', 400);
    }

    console.log(
      `RevenueCat event: ${event.type} for user ${event.app_user_id} (product: ${event.product_id})`,
    );

    // Skip sandbox events in production
    const isProduction = Deno.env.get('ENVIRONMENT') === 'production';
    if (isProduction && event.environment === 'SANDBOX') {
      return jsonResponse({
        success: true,
        message: 'Sandbox event ignored in production',
      });
    }

    // Create admin Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Resolve the Supabase user ID from app_user_id
    // RevenueCat sends the app_user_id which should be the Supabase auth user ID
    const supabaseUserId = event.app_user_id;

    // Verify the user exists in our system
    const { data: userProfile, error: profileError } = await adminClient
      .from('profiles')
      .select('id, is_premium, premium_expires_at')
      .eq('id', supabaseUserId)
      .maybeSingle();

    if (profileError || !userProfile) {
      console.error(
        `User not found for app_user_id: ${supabaseUserId}`,
        profileError,
      );
      // Return 200 to prevent RevenueCat from retrying
      return jsonResponse({
        success: true,
        warning: 'User not found in database',
      });
    }

    // Determine the new subscription status
    const newStatus = EVENT_STATUS_MAP[event.type];
    if (!newStatus) {
      console.log(`Unhandled event type: ${event.type}, skipping`);
      return jsonResponse({
        success: true,
        message: `Event type ${event.type} acknowledged but not processed`,
      });
    }

    // Calculate dates
    const startsAt = event.purchased_at_ms
      ? new Date(event.purchased_at_ms).toISOString()
      : new Date().toISOString();

    const expiresAt = event.expiration_at_ms
      ? new Date(event.expiration_at_ms).toISOString()
      : null;

    const platform = STORE_PLATFORM_MAP[event.store] ?? 'web';

    // Determine billing interval from product ID
    const billingInterval = inferBillingInterval(event.product_id);

    // Determine plan name from product ID
    const planName = inferPlanName(event.product_id);

    // Process based on event type
    switch (event.type) {
      case 'INITIAL_PURCHASE': {
        // Create new subscription record
        await adminClient
          .from('subscriptions')
          .upsert(
            {
              user_id: supabaseUserId,
              plan_id: event.product_id,
              plan_name: planName,
              status: event.is_trial_period ? 'trial' : 'active',
              platform,
              store_product_id: event.product_id,
              store_transaction_id: event.transaction_id ?? event.original_transaction_id,
              starts_at: startsAt,
              expires_at: expiresAt ?? new Date(Date.now() + 365 * 86400000).toISOString(),
              trial_ends_at: event.is_trial_period ? expiresAt : null,
              price_amount: event.price_in_purchased_currency
                ? Math.round(event.price_in_purchased_currency * 100)
                : null,
              price_currency: event.currency ?? 'USD',
              billing_interval: billingInterval,
              auto_renew: true,
            },
            { onConflict: 'store_transaction_id' },
          );

        // Activate premium on the profile
        await activatePremium(adminClient, supabaseUserId, expiresAt);
        break;
      }

      case 'RENEWAL': {
        // Update existing subscription
        await adminClient
          .from('subscriptions')
          .update({
            status: 'active',
            expires_at: expiresAt,
            store_transaction_id: event.transaction_id,
            auto_renew: true,
          })
          .eq('user_id', supabaseUserId)
          .eq('plan_id', event.product_id)
          .in('status', ['active', 'grace_period']);

        // Extend premium
        await activatePremium(adminClient, supabaseUserId, expiresAt);
        break;
      }

      case 'CANCELLATION': {
        // Mark as cancelled (still active until expiration)
        await adminClient
          .from('subscriptions')
          .update({
            status: 'cancelled',
            cancelled_at: new Date().toISOString(),
            auto_renew: false,
          })
          .eq('user_id', supabaseUserId)
          .eq('plan_id', event.product_id)
          .in('status', ['active', 'trial']);

        // Premium remains active until expiration date
        // Don't revoke is_premium yet
        break;
      }

      case 'EXPIRATION': {
        // Subscription has fully expired
        await adminClient
          .from('subscriptions')
          .update({
            status: 'expired',
            auto_renew: false,
          })
          .eq('user_id', supabaseUserId)
          .eq('plan_id', event.product_id);

        // Revoke premium
        await deactivatePremium(adminClient, supabaseUserId);
        break;
      }

      case 'BILLING_ISSUE': {
        // Grace period - payment failed but subscription isn't expired yet
        await adminClient
          .from('subscriptions')
          .update({
            status: 'grace_period',
          })
          .eq('user_id', supabaseUserId)
          .eq('plan_id', event.product_id)
          .eq('status', 'active');

        // Keep premium active during grace period
        break;
      }

      case 'PRODUCT_CHANGE': {
        // User changed plans (upgrade/downgrade)
        const newProductId = event.new_product_id ?? event.product_id;
        const newPlanName = inferPlanName(newProductId);
        const newBillingInterval = inferBillingInterval(newProductId);

        // Expire the old subscription
        await adminClient
          .from('subscriptions')
          .update({
            status: 'expired',
            auto_renew: false,
          })
          .eq('user_id', supabaseUserId)
          .neq('plan_id', newProductId)
          .in('status', ['active', 'trial']);

        // Create/update the new subscription
        await adminClient
          .from('subscriptions')
          .upsert(
            {
              user_id: supabaseUserId,
              plan_id: newProductId,
              plan_name: newPlanName,
              status: 'active',
              platform,
              store_product_id: newProductId,
              store_transaction_id: event.transaction_id,
              starts_at: startsAt,
              expires_at: expiresAt ?? new Date(Date.now() + 365 * 86400000).toISOString(),
              price_amount: event.price_in_purchased_currency
                ? Math.round(event.price_in_purchased_currency * 100)
                : null,
              price_currency: event.currency ?? 'USD',
              billing_interval: newBillingInterval,
              auto_renew: true,
            },
            { onConflict: 'store_transaction_id' },
          );

        // Keep premium active
        await activatePremium(adminClient, supabaseUserId, expiresAt);
        break;
      }

      case 'UNCANCELLATION': {
        // User re-enabled auto-renew
        await adminClient
          .from('subscriptions')
          .update({
            status: 'active',
            cancelled_at: null,
            auto_renew: true,
          })
          .eq('user_id', supabaseUserId)
          .eq('plan_id', event.product_id)
          .eq('status', 'cancelled');
        break;
      }

      default:
        console.log(`Event type ${event.type} not handled`);
    }

    // Log the transaction for audit trail
    await logTransaction(adminClient, supabaseUserId, event);

    return jsonResponse({ success: true, eventType: event.type });
  } catch (err) {
    console.error('RevenueCat webhook error:', err);
    // Return 200 even on error to prevent RevenueCat from retrying
    // (we log the error for investigation)
    return jsonResponse({
      success: false,
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  }
});

// --- Helper Functions ---

/**
 * Activates premium status on a user's profile.
 */
async function activatePremium(
  adminClient: any,
  userId: string,
  expiresAt: string | null,
): Promise<void> {
  const { error } = await adminClient
    .from('profiles')
    .update({
      is_premium: true,
      premium_expires_at: expiresAt,
    })
    .eq('id', userId);

  if (error) {
    console.error(`Error activating premium for user ${userId}:`, error);
  }
}

/**
 * Deactivates premium status on a user's profile.
 */
async function deactivatePremium(
  adminClient: any,
  userId: string,
): Promise<void> {
  const { error } = await adminClient
    .from('profiles')
    .update({
      is_premium: false,
      premium_expires_at: null,
    })
    .eq('id', userId);

  if (error) {
    console.error(`Error deactivating premium for user ${userId}:`, error);
  }
}

/**
 * Infers the billing interval from a product ID.
 */
function inferBillingInterval(productId: string): string {
  const lower = productId.toLowerCase();
  if (lower.includes('lifetime') || lower.includes('forever')) return 'lifetime';
  if (lower.includes('year') || lower.includes('annual')) return 'yearly';
  return 'monthly';
}

/**
 * Infers a human-readable plan name from a product ID.
 */
function inferPlanName(productId: string): string {
  const lower = productId.toLowerCase();
  if (lower.includes('lifetime')) return 'Premium Lifetime';
  if (lower.includes('year') || lower.includes('annual')) return 'Premium Yearly';
  return 'Premium Monthly';
}

/**
 * Logs the RevenueCat event to the currency_transactions table as an audit trail.
 */
async function logTransaction(
  adminClient: any,
  userId: string,
  event: RevenueCatEvent,
): Promise<void> {
  try {
    // We log to a general-purpose audit approach using the subscriptions table's updated_at
    // For a dedicated audit log, you could create a separate table
    // Here we just log to console for observability
    console.log(JSON.stringify({
      audit: 'revenuecat_event',
      userId,
      eventType: event.type,
      productId: event.product_id,
      transactionId: event.transaction_id,
      store: event.store,
      environment: event.environment,
      isTrial: event.is_trial_period,
      price: event.price_in_purchased_currency,
      currency: event.currency,
      timestamp: new Date(event.event_timestamp_ms).toISOString(),
    }));
  } catch (err) {
    console.error('Error logging transaction:', err);
  }
}
