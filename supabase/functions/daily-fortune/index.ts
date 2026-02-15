// ============================================================================
// Daily Fortune Generator Edge Function
// Generates a daily fortune for the couple based on BaZi/destiny data.
//
// POST /daily-fortune
// Body: { coupleId, language? }
// Returns: { fortune }
// ============================================================================

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { authenticateRequest, AuthContext } from '../_shared/auth.ts';
import { callAI, logAIUsage } from '../_shared/ai-client.ts';
import { buildCoupleContext } from '../_shared/context-builder.ts';
import { checkUsageLimit } from '../_shared/usage-guard.ts';

const FEATURE = 'daily_fortune';

interface DailyFortuneRequest {
  coupleId: string;
  language?: string;
}

serve(async (req: Request) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    // Authenticate
    const authResult = await authenticateRequest(req);
    if (authResult instanceof Response) return authResult;

    const { userId, supabaseClient } = authResult as AuthContext;

    // Parse body
    const body: DailyFortuneRequest = await req.json();
    const { coupleId, language = 'en' } = body;

    if (!coupleId) {
      return errorResponse('Missing required field: coupleId');
    }

    // Verify user belongs to couple and get premium status
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('is_premium, couple_id')
      .eq('id', userId)
      .single();

    if (!profile || profile.couple_id !== coupleId) {
      return errorResponse('User does not belong to this couple', 403);
    }

    // Check if fortune already exists for today
    const today = new Date().toISOString().split('T')[0];
    const { data: existingFortune } = await supabaseClient
      .from('daily_fortunes')
      .select('*')
      .eq('couple_id', coupleId)
      .eq('fortune_date', today)
      .maybeSingle();

    if (existingFortune) {
      // Mark as viewed by this user
      const isUserA = await isFirstPartner(userId, coupleId, supabaseClient);
      const viewedColumn = isUserA ? 'viewed_by_a' : 'viewed_by_b';

      await supabaseClient
        .from('daily_fortunes')
        .update({ [viewedColumn]: true })
        .eq('id', existingFortune.id);

      return jsonResponse({
        fortune: formatFortuneResponse(existingFortune, profile.is_premium),
        isExisting: true,
      });
    }

    // Check usage limit
    const usageCheck = await checkUsageLimit(
      userId,
      FEATURE,
      profile.is_premium,
      supabaseClient,
    );

    if (!usageCheck.allowed) {
      return errorResponse(
        'Daily fortune limit reached.',
        429,
        { remaining: usageCheck.remaining, limit: usageCheck.limit },
      );
    }

    // Build couple context
    const context = await buildCoupleContext(coupleId, supabaseClient);

    // Fetch BaZi data if available
    const { data: destinyReading } = await supabaseClient
      .from('destiny_readings')
      .select('user_a_elements, user_b_elements, compatibility_score')
      .eq('couple_id', coupleId)
      .order('reading_year', { ascending: false })
      .limit(1)
      .maybeSingle();

    const baziContext = destinyReading
      ? `
BaZi Element Data:
  Partner A elements: ${JSON.stringify(destinyReading.user_a_elements)}
  Partner B elements: ${JSON.stringify(destinyReading.user_b_elements)}
  Compatibility: ${destinyReading.compatibility_score}/100`
      : 'No BaZi data available. Generate fortune based on general principles.';

    // Build language instruction
    const languageInstruction = {
      ko: '반드시 한국어로 작성해. 운세에 어울리는 따뜻하고 신비로운 어조를 사용해.',
      ja: '必ず日本語で作成してください。運勢にふさわしい温かく神秘的な口調を使ってください。',
      en: 'Write in warm, slightly mystical English.',
    }[language] ?? 'Write in warm, slightly mystical English.';

    // Determine depth based on premium status
    const detailLevel = profile.is_premium
      ? 'Generate a DETAILED fortune including: overall summary, love/communication/activity sub-scores (1-100 each), specific advice, a warning if relevant, and lucky color/number/direction.'
      : 'Generate a BASIC fortune including: overall summary (2-3 sentences), overall score (1-100), one piece of advice, and a lucky emoji.';

    const systemPrompt = `You are a mystical fortune teller who specializes in couple astrology and Eastern destiny reading.

## The Couple
${context.coupleProfile}

## BaZi / Destiny Data
${baziContext}

## Today's Date
${today} (${new Date(today).toLocaleDateString('en-US', { weekday: 'long' })})

## Instructions
${detailLevel}

${languageInstruction}

Respond in valid JSON with this exact structure:
{
  "summary": "2-3 sentence overall fortune",
  "overall_score": 75,
  "love_score": 80,
  "communication_score": 70,
  "activity_score": 85,
  "lucky_color": "blue",
  "lucky_number": 7,
  "emoji": "star emoji",
  "advice": "specific advice for today",
  "warning": "optional warning or null",
  "element_energy": "dominant element energy today"${profile.is_premium ? ',\n  "detailed_reading": "extended 3-4 paragraph reading"' : ''}
}`;

    const aiResponse = await callAI({
      systemPrompt,
      messages: [
        { role: 'user', content: 'Generate our daily fortune for today.' },
      ],
      coupleId,
      feature: FEATURE,
      maxTokens: profile.is_premium ? 1024 : 512,
    });

    // Parse the JSON response
    let fortuneData: Record<string, unknown>;
    try {
      // Strip markdown code fences if present
      const cleaned = aiResponse.content
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      fortuneData = JSON.parse(cleaned);
    } catch {
      console.error('Failed to parse fortune JSON:', aiResponse.content);
      // Fallback: use the raw text as summary
      fortuneData = {
        summary: aiResponse.content.substring(0, 500),
        overall_score: 70,
        emoji: '✨',
        advice: 'Enjoy your day together!',
      };
    }

    // Save to database
    const isUserA = await isFirstPartner(userId, coupleId, supabaseClient);

    const { data: savedFortune, error: insertError } = await supabaseClient
      .from('daily_fortunes')
      .insert({
        couple_id: coupleId,
        fortune_date: today,
        summary: fortuneData.summary ?? '',
        overall_score: fortuneData.overall_score ?? null,
        lucky_color: fortuneData.lucky_color ?? null,
        lucky_number: fortuneData.lucky_number ?? null,
        emoji: fortuneData.emoji ?? null,
        detailed_reading: fortuneData.detailed_reading ?? null,
        love_score: fortuneData.love_score ?? null,
        communication_score: fortuneData.communication_score ?? null,
        activity_score: fortuneData.activity_score ?? null,
        advice: fortuneData.advice ?? null,
        element_energy: fortuneData.element_energy ?? null,
        model_used: aiResponse.model,
        language,
        viewed_by_a: isUserA,
        viewed_by_b: !isUserA,
      })
      .select('*')
      .single();

    if (insertError) {
      console.error('Error saving fortune:', insertError);
      // Handle concurrent creation
      if (insertError.code === '23505') {
        const { data: concurrent } = await supabaseClient
          .from('daily_fortunes')
          .select('*')
          .eq('couple_id', coupleId)
          .eq('fortune_date', today)
          .single();

        if (concurrent) {
          return jsonResponse({
            fortune: formatFortuneResponse(concurrent, profile.is_premium),
            isExisting: true,
          });
        }
      }
      return errorResponse('Failed to save fortune', 500);
    }

    // Log usage
    await logAIUsage(
      supabaseClient,
      userId,
      FEATURE,
      aiResponse.tokensInput,
      aiResponse.tokensOutput,
    );

    return jsonResponse({
      fortune: formatFortuneResponse(savedFortune, profile.is_premium),
      isExisting: false,
    });
  } catch (err) {
    console.error('Daily fortune error:', err);
    return errorResponse(
      err instanceof Error ? err.message : 'Internal server error',
      500,
    );
  }
});

// --- Helper Functions ---

/**
 * Determines if the user is Partner A (user1) in the couple.
 */
async function isFirstPartner(
  userId: string,
  coupleId: string,
  supabaseClient: any,
): Promise<boolean> {
  const { data } = await supabaseClient
    .from('couples')
    .select('user1_id')
    .eq('id', coupleId)
    .single();

  return data?.user1_id === userId;
}

/**
 * Formats the fortune record into the API response shape.
 * Hides detailed fields from free users.
 */
function formatFortuneResponse(
  fortune: Record<string, unknown>,
  isPremium: boolean,
): Record<string, unknown> {
  const base = {
    id: fortune.id,
    date: fortune.fortune_date,
    summary: fortune.summary,
    overallScore: fortune.overall_score,
    emoji: fortune.emoji,
    advice: fortune.advice,
    luckyColor: fortune.lucky_color,
    luckyNumber: fortune.lucky_number,
  };

  if (!isPremium) return base;

  return {
    ...base,
    loveScore: fortune.love_score,
    communicationScore: fortune.communication_score,
    activityScore: fortune.activity_score,
    detailedReading: fortune.detailed_reading,
    warning: fortune.warning,
    elementEnergy: fortune.element_energy,
  };
}
