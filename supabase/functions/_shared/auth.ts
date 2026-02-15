// ============================================================================
// JWT Validation Helper for Edge Functions
// Extracts and validates the user session from the Authorization header.
// Returns an authenticated Supabase client scoped to the user.
// ============================================================================

import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.95.3';
import { errorResponse } from './cors.ts';

export interface AuthContext {
  userId: string;
  supabaseClient: SupabaseClient;
}

/**
 * Validates the JWT from the request Authorization header.
 * Returns { userId, supabaseClient } on success or a Response on failure.
 */
export async function authenticateRequest(
  req: Request,
): Promise<AuthContext | Response> {
  const authHeader = req.headers.get('Authorization');

  if (!authHeader) {
    return errorResponse('Missing Authorization header', 401);
  }

  const token = authHeader.replace('Bearer ', '');

  if (!token) {
    return errorResponse('Invalid Authorization header format', 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');

  if (!supabaseUrl || !supabaseAnonKey) {
    return errorResponse('Server configuration error', 500);
  }

  // Create a client scoped to the user's JWT
  const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: { Authorization: `Bearer ${token}` },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // Verify the token by fetching the user
  const {
    data: { user },
    error,
  } = await supabaseClient.auth.getUser(token);

  if (error || !user) {
    return errorResponse('Invalid or expired token', 401);
  }

  return {
    userId: user.id,
    supabaseClient,
  };
}

/**
 * Creates an admin Supabase client using the service role key.
 * Use sparingly -- only when operations must bypass RLS.
 */
export function createAdminClient(): SupabaseClient {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
