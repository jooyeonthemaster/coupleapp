// ============================================================================
// Usage Limit Guard
// Checks whether a user has remaining quota for a given AI feature.
// Free-tier limits are enforced here; premium users bypass all limits.
// ============================================================================

/** Daily limits for free-tier users per feature. */
const FREE_DAILY_LIMITS: Record<string, number> = {
  pet_chat: 5,
  daily_fortune: 1,
  tarot_reading: 1,
  face_reading: 1,
  palm_reading: 1,
  diary_analysis: 3,
  daily_question: 1,
  balance_game: 3,
  mission: 1,
};

/** Monthly limits for features that are tracked monthly instead. */
const FREE_MONTHLY_LIMITS: Record<string, number> = {
  conflict_judge: 3,
  destiny_reading: 1,
};

/** Maps feature keys to the column name in daily_usage. */
const DAILY_COLUMN_MAP: Record<string, string> = {
  pet_chat: 'pet_chat_count',
  daily_fortune: 'fortune_count',
  tarot_reading: 'tarot_count',
  face_reading: 'face_reading_count',
  palm_reading: 'palm_reading_count',
  diary_analysis: 'diary_ai_count',
  daily_question: 'fortune_count', // shares slot with fortune for simplicity
  balance_game: 'pet_chat_count',  // shares slot
  mission: 'fortune_count',        // shares slot
};

/** Maps feature keys to the column name in monthly_usage. */
const MONTHLY_COLUMN_MAP: Record<string, string> = {
  conflict_judge: 'total_conflict_mediations',
  destiny_reading: 'total_fortunes', // reuses column
};

export interface UsageLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
}

/**
 * Checks whether the user can use a given AI feature.
 * Premium users always get { allowed: true, remaining: Infinity, limit: Infinity }.
 */
export async function checkUsageLimit(
  userId: string,
  feature: string,
  isPremium: boolean,
  supabaseClient: any,
): Promise<UsageLimitResult> {
  // Premium users have no limits
  if (isPremium) {
    return { allowed: true, remaining: Infinity, limit: Infinity };
  }

  // Check if this feature has a monthly limit
  if (FREE_MONTHLY_LIMITS[feature] !== undefined) {
    return checkMonthlyLimit(userId, feature, supabaseClient);
  }

  // Otherwise check daily limit
  return checkDailyLimit(userId, feature, supabaseClient);
}

async function checkDailyLimit(
  userId: string,
  feature: string,
  supabaseClient: any,
): Promise<UsageLimitResult> {
  const limit = FREE_DAILY_LIMITS[feature];

  // If no limit is defined for this feature, allow it
  if (limit === undefined) {
    return { allowed: true, remaining: Infinity, limit: Infinity };
  }

  const column = DAILY_COLUMN_MAP[feature];
  if (!column) {
    return { allowed: true, remaining: Infinity, limit: Infinity };
  }

  const today = new Date().toISOString().split('T')[0];

  const { data, error } = await supabaseClient
    .from('daily_usage')
    .select(column)
    .eq('user_id', userId)
    .eq('usage_date', today)
    .maybeSingle();

  if (error) {
    console.error('Error checking daily usage:', error);
    // On error, allow the request to proceed but log it
    return { allowed: true, remaining: limit, limit };
  }

  const currentCount = data?.[column] ?? 0;
  const remaining = Math.max(0, limit - currentCount);

  return {
    allowed: remaining > 0,
    remaining,
    limit,
  };
}

async function checkMonthlyLimit(
  userId: string,
  feature: string,
  supabaseClient: any,
): Promise<UsageLimitResult> {
  const limit = FREE_MONTHLY_LIMITS[feature]!;
  const column = MONTHLY_COLUMN_MAP[feature];

  if (!column) {
    return { allowed: true, remaining: Infinity, limit: Infinity };
  }

  const now = new Date();
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

  const { data, error } = await supabaseClient
    .from('monthly_usage')
    .select(column)
    .eq('user_id', userId)
    .eq('usage_month', monthStart)
    .maybeSingle();

  if (error) {
    console.error('Error checking monthly usage:', error);
    return { allowed: true, remaining: limit, limit };
  }

  const currentCount = data?.[column] ?? 0;
  const remaining = Math.max(0, limit - currentCount);

  return {
    allowed: remaining > 0,
    remaining,
    limit,
  };
}
