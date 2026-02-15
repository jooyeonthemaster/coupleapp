// ============================================================================
// Tarot Reading Edge Function
// Interprets tarot card spreads for couples using AI.
//
// POST /tarot-reading
// Body: { coupleId, spreadType, question?, cards, language? }
// Returns: { reading }
// ============================================================================

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { authenticateRequest, AuthContext } from '../_shared/auth.ts';
import { callAI, logAIUsage } from '../_shared/ai-client.ts';
import { buildCoupleContext } from '../_shared/context-builder.ts';
import { checkUsageLimit } from '../_shared/usage-guard.ts';

const FEATURE = 'tarot_reading';

const VALID_SPREAD_TYPES = ['single', 'three_card', 'couple_spread', 'celtic_cross'];

interface TarotCard {
  position: string;
  cardName: string;
  reversed: boolean;
}

interface TarotReadingRequest {
  coupleId: string;
  spreadType: string;
  question?: string;
  cards: TarotCard[];
  language?: string;
}

const SPREAD_DESCRIPTIONS: Record<string, string> = {
  single: 'Single Card Draw: One card for a direct answer or daily guidance.',
  three_card: 'Three Card Spread: Past / Present / Future reading.',
  couple_spread: 'Couple Spread: Partner A / The Relationship / Partner B reading.',
  celtic_cross: 'Celtic Cross: A comprehensive 10-card reading covering situation, challenges, past, future, above, below, advice, environment, hopes/fears, and outcome.',
};

const POSITION_MEANINGS: Record<string, string[]> = {
  single: ['The Answer'],
  three_card: ['Past', 'Present', 'Future'],
  couple_spread: ['Partner A', 'The Relationship', 'Partner B'],
  celtic_cross: [
    'Present Situation', 'Challenge/Crossing', 'Distant Past',
    'Recent Past', 'Best Outcome', 'Near Future',
    'Your Approach', 'Environment/Others', 'Hopes and Fears', 'Final Outcome',
  ],
};

serve(async (req: Request) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    // Authenticate
    const authResult = await authenticateRequest(req);
    if (authResult instanceof Response) return authResult;

    const { userId, supabaseClient } = authResult as AuthContext;

    // Parse body
    const body: TarotReadingRequest = await req.json();
    const { coupleId, spreadType, question, cards, language = 'en' } = body;

    if (!coupleId || !spreadType || !cards || !Array.isArray(cards)) {
      return errorResponse(
        'Missing required fields: coupleId, spreadType, cards',
      );
    }

    if (!VALID_SPREAD_TYPES.includes(spreadType)) {
      return errorResponse(
        `Invalid spread type. Must be one of: ${VALID_SPREAD_TYPES.join(', ')}`,
      );
    }

    if (cards.length === 0) {
      return errorResponse('At least one card must be provided');
    }

    // Validate each card has required fields
    for (const card of cards) {
      if (!card.cardName || card.position === undefined) {
        return errorResponse(
          'Each card must have "cardName" and "position" fields',
        );
      }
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

    // Check usage limit
    const usageCheck = await checkUsageLimit(
      userId,
      FEATURE,
      profile.is_premium,
      supabaseClient,
    );

    if (!usageCheck.allowed) {
      return errorResponse(
        'Daily tarot reading limit reached. Upgrade to Premium for unlimited readings.',
        429,
        { remaining: usageCheck.remaining, limit: usageCheck.limit },
      );
    }

    // Build couple context
    const context = await buildCoupleContext(coupleId, supabaseClient);

    // Build the cards description for the prompt
    const cardsDescription = cards
      .map((card, index) => {
        const positionMeaning =
          POSITION_MEANINGS[spreadType]?.[index] ?? card.position;
        const orientation = card.reversed ? 'Reversed' : 'Upright';
        return `Position ${index + 1} (${positionMeaning}): ${card.cardName} - ${orientation}`;
      })
      .join('\n');

    // Build language instruction
    const languageInstruction = {
      ko: '반드시 한국어로 작성해. 타로 리딩에 어울리는 신비롭고 통찰력 있는 어조를 사용해.',
      ja: '必ず日本語で作成してください。タロットリーディングにふさわしい神秘的で洞察力のある口調を使ってください。',
      en: 'Write in a mystical, insightful tone befitting tarot reading.',
    }[language] ?? 'Write in a mystical, insightful tone befitting tarot reading.';

    const systemPrompt = `You are an intuitive tarot reader specializing in love and relationship readings for couples.

## The Couple
${context.coupleProfile}

## Their Pet
${context.petPersonality}

## Spread Type
${SPREAD_DESCRIPTIONS[spreadType] ?? spreadType}

## Cards Drawn
${cardsDescription}

${question ? `## The Question\n"${question}"` : '## No specific question was asked. Provide general guidance for the couple.'}

## Instructions
Provide a detailed and meaningful tarot reading for this couple.
- Interpret each card individually in its position context.
- Consider reversed meanings where applicable (blocked energy, internal focus, or shadow aspects).
- Weave the individual cards into a cohesive narrative.
- Focus on relationship dynamics, communication, and emotional connection.
- End with practical, actionable advice for the couple.
- Include a brief comment from the couple's pet companion.
- ${languageInstruction}

Respond with ONLY valid JSON in this exact structure:
{
  "individual_readings": [
    {
      "position": "Position name",
      "card": "Card name",
      "reversed": false,
      "interpretation": "What this card means in this position for the couple..."
    }
  ],
  "overall_reading": "Comprehensive 2-4 paragraph synthesis of all the cards together...",
  "love_guidance": "Specific guidance for the couple's love life based on the reading...",
  "action_advice": "2-3 concrete things the couple can do based on this reading...",
  "pet_commentary": "A short, in-character comment from the couple's pet about the reading..."
}`;

    const aiResponse = await callAI({
      systemPrompt,
      messages: [
        {
          role: 'user',
          content: question
            ? `I drew these cards with the question: "${question}". Please interpret them.`
            : 'I drew these cards for a general relationship reading. Please interpret them.',
        },
      ],
      coupleId,
      feature: FEATURE,
      maxTokens: spreadType === 'celtic_cross' ? 2048 : 1024,
    });

    // Parse the JSON response
    let readingData: Record<string, unknown>;
    try {
      const cleaned = aiResponse.content
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      readingData = JSON.parse(cleaned);
    } catch {
      console.error('Failed to parse tarot reading JSON:', aiResponse.content);
      readingData = {
        individual_readings: [],
        overall_reading: aiResponse.content.substring(0, 3000),
        love_guidance: null,
        action_advice: null,
        pet_commentary: null,
      };
    }

    // Build card_positions data for storage
    const cardPositions = cards.map((card, index) => ({
      position: POSITION_MEANINGS[spreadType]?.[index] ?? card.position,
      card: card.cardName,
      reversed: card.reversed,
      interpretation: Array.isArray(readingData.individual_readings)
        ? (readingData.individual_readings as Array<Record<string, unknown>>)[index]?.interpretation ?? null
        : null,
    }));

    // Save to database
    const { data: savedReading, error: insertError } = await supabaseClient
      .from('tarot_readings')
      .insert({
        couple_id: coupleId,
        user_id: userId,
        spread_type: spreadType,
        question: question ?? null,
        cards_drawn: cards,
        card_positions: cardPositions,
        overall_reading: readingData.overall_reading ?? '',
        love_guidance: readingData.love_guidance ?? null,
        action_advice: readingData.action_advice ?? null,
        pet_commentary: readingData.pet_commentary ?? null,
        model_used: aiResponse.model,
        language,
      })
      .select('id, created_at')
      .single();

    if (insertError) {
      console.error('Error saving tarot reading:', insertError);
      return errorResponse('Failed to save tarot reading', 500);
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
      reading: {
        id: savedReading.id,
        spreadType,
        question: question ?? null,
        individualReadings: readingData.individual_readings,
        overallReading: readingData.overall_reading,
        loveGuidance: readingData.love_guidance,
        actionAdvice: readingData.action_advice,
        petCommentary: readingData.pet_commentary,
        createdAt: savedReading.created_at,
      },
      usage: {
        remaining: usageCheck.remaining - 1,
        limit: usageCheck.limit,
      },
    });
  } catch (err) {
    console.error('Tarot reading error:', err);
    return errorResponse(
      err instanceof Error ? err.message : 'Internal server error',
      500,
    );
  }
});
