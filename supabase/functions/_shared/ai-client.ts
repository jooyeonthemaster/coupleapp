// ============================================================================
// Claude AI Client Wrapper
// Manages model selection per feature, API calls, and usage logging.
// ============================================================================

const MODEL_MAP = {
  sonnet: 'claude-sonnet-4-20250514',
  haiku: 'claude-haiku-4-5-20251001',
} as const;

const FEATURE_MODEL: Record<string, keyof typeof MODEL_MAP> = {
  pet_chat: 'sonnet',
  conflict_judge: 'sonnet',
  destiny_reading: 'sonnet',
  face_reading: 'sonnet',
  palm_reading: 'sonnet',
  tarot_reading: 'haiku',
  daily_fortune: 'haiku',
  daily_question: 'haiku',
  balance_game: 'haiku',
  pet_comment: 'haiku',
  mission: 'haiku',
  diary_analysis: 'haiku',
};

export interface AICallOptions {
  /** Override model tier. If omitted, determined by feature. */
  model?: keyof typeof MODEL_MAP;
  /** Max tokens to generate. Defaults to 1024. */
  maxTokens?: number;
  /** System prompt for the conversation. */
  systemPrompt: string;
  /** Message history in user/assistant alternation. */
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  /** Couple ID for usage tracking. */
  coupleId: string;
  /** Feature identifier for model selection and usage tracking. */
  feature: string;
}

export interface AIResponse {
  content: string;
  model: string;
  tokensInput: number;
  tokensOutput: number;
}

/**
 * Calls the Claude API with appropriate model selection based on feature.
 * Logs usage data to the database for cost tracking.
 */
export async function callAI(options: AICallOptions): Promise<AIResponse> {
  const {
    model: modelOverride,
    maxTokens = 1024,
    systemPrompt,
    messages,
    feature,
  } = options;

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY not configured');
  }

  // Determine the model: explicit override > feature mapping > default haiku
  const modelTier =
    modelOverride ?? FEATURE_MODEL[feature] ?? 'haiku';
  const modelId = MODEL_MAP[modelTier];

  const requestBody = {
    model: modelId,
    max_tokens: maxTokens,
    system: systemPrompt,
    messages: messages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
  };

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`Claude API error [${response.status}]:`, errorBody);
    throw new Error(
      `Claude API returned ${response.status}: ${errorBody}`,
    );
  }

  const data = await response.json();

  // Extract the text content from the response
  const textBlock = data.content?.find(
    (block: { type: string }) => block.type === 'text',
  );

  if (!textBlock) {
    throw new Error('No text content in Claude API response');
  }

  return {
    content: textBlock.text,
    model: modelId,
    tokensInput: data.usage?.input_tokens ?? 0,
    tokensOutput: data.usage?.output_tokens ?? 0,
  };
}

/**
 * Logs AI usage to the daily_usage and monthly_usage tables.
 * Uses an admin client to bypass RLS.
 */
export async function logAIUsage(
  supabaseClient: any,
  userId: string,
  feature: string,
  tokensInput: number,
  tokensOutput: number,
): Promise<void> {
  const today = new Date().toISOString().split('T')[0];
  const monthStart = `${today.substring(0, 7)}-01`;

  // Map feature to the column name in daily_usage
  const featureColumnMap: Record<string, string> = {
    pet_chat: 'pet_chat_count',
    daily_fortune: 'fortune_count',
    tarot_reading: 'tarot_count',
    face_reading: 'face_reading_count',
    palm_reading: 'palm_reading_count',
    conflict_judge: 'conflict_mediation_count',
    diary_analysis: 'diary_ai_count',
  };

  const column = featureColumnMap[feature];

  // Upsert daily usage
  if (column) {
    await supabaseClient.rpc('increment_daily_usage', {
      p_user_id: userId,
      p_date: today,
      p_column: column,
      p_tokens_in: tokensInput,
      p_tokens_out: tokensOutput,
    });
  }

  // Map feature to the monthly column
  const monthlyColumnMap: Record<string, string> = {
    pet_chat: 'total_pet_chats',
    daily_fortune: 'total_fortunes',
    tarot_reading: 'total_tarot',
    face_reading: 'total_face_readings',
    palm_reading: 'total_palm_readings',
    conflict_judge: 'total_conflict_mediations',
    diary_analysis: 'total_diary_ai',
  };

  const monthlyColumn = monthlyColumnMap[feature];

  if (monthlyColumn) {
    await supabaseClient.rpc('increment_monthly_usage', {
      p_user_id: userId,
      p_month: monthStart,
      p_column: monthlyColumn,
      p_tokens_in: tokensInput,
      p_tokens_out: tokensOutput,
    });
  }
}
