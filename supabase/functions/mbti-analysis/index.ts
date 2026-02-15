// ============================================================================
// MBTI Analysis Edge Function
// Generates detailed MBTI compatibility analysis for a couple.
//
// POST /mbti-analysis
// Body: { coupleId, userMbti, partnerMbti, language? }
// Returns: { analysis }
// ============================================================================

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { authenticateRequest, AuthContext } from '../_shared/auth.ts';
import { callAI, logAIUsage } from '../_shared/ai-client.ts';
import { buildCoupleContext } from '../_shared/context-builder.ts';

const FEATURE = 'pet_comment'; // Uses haiku via the pet_comment feature slot

const VALID_MBTI_TYPES = [
  'INTJ', 'INTP', 'ENTJ', 'ENTP',
  'INFJ', 'INFP', 'ENFJ', 'ENFP',
  'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ',
  'ISTP', 'ISFP', 'ESTP', 'ESFP',
];

interface MbtiAnalysisRequest {
  coupleId: string;
  userMbti: string;
  partnerMbti: string;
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
    const body: MbtiAnalysisRequest = await req.json();
    const { coupleId, userMbti, partnerMbti, language = 'en' } = body;

    if (!coupleId || !userMbti || !partnerMbti) {
      return errorResponse(
        'Missing required fields: coupleId, userMbti, partnerMbti',
      );
    }

    const normalizedUserMbti = userMbti.toUpperCase().trim();
    const normalizedPartnerMbti = partnerMbti.toUpperCase().trim();

    if (!VALID_MBTI_TYPES.includes(normalizedUserMbti)) {
      return errorResponse(`Invalid MBTI type: ${userMbti}`);
    }

    if (!VALID_MBTI_TYPES.includes(normalizedPartnerMbti)) {
      return errorResponse(`Invalid MBTI type: ${partnerMbti}`);
    }

    // Verify user belongs to couple
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('is_premium, couple_id')
      .eq('id', userId)
      .single();

    if (!profile || profile.couple_id !== coupleId) {
      return errorResponse('User does not belong to this couple', 403);
    }

    // Check if analysis already exists for this MBTI combination
    const { data: existingAnalysis } = await supabaseClient
      .from('mbti_analyses')
      .select('*')
      .eq('couple_id', coupleId)
      .eq('user_a_mbti', normalizedUserMbti)
      .eq('user_b_mbti', normalizedPartnerMbti)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingAnalysis) {
      return jsonResponse({
        analysis: formatAnalysisResponse(existingAnalysis),
        isExisting: true,
      });
    }

    // Build couple context
    const context = await buildCoupleContext(coupleId, supabaseClient);

    // Cognitive function stacks for deeper analysis
    const cognitiveStacks = getCognitiveFunctions(normalizedUserMbti, normalizedPartnerMbti);

    // Build language instruction
    const languageInstruction = {
      ko: '반드시 한국어로 작성해. MBTI 분석에 어울리는 전문적이면서도 친근한 어조를 사용해.',
      ja: '必ず日本語で作成してください。MBTI分析にふさわしい専門的でありながら親しみやすい口調を使ってください。',
      en: 'Write in a professional yet warm and accessible tone.',
    }[language] ?? 'Write in a professional yet warm and accessible tone.';

    const systemPrompt = `You are an expert MBTI relationship counselor who provides deep, actionable compatibility analyses for couples.

## The Couple
${context.coupleProfile}

## Their Pet
${context.petPersonality}

## MBTI Analysis Request
Partner A: ${normalizedUserMbti}
Partner B: ${normalizedPartnerMbti}

## Cognitive Function Stacks
${cognitiveStacks}

## Instructions
Provide a comprehensive MBTI compatibility analysis.
- Analyze cognitive function interactions (not just letter-level compatibility).
- Consider how each partner's dominant function interacts with the other's.
- Provide practical, specific examples (not generic MBTI descriptions).
- Include potential shadow function triggers and how to handle them.
- End with a brief pet commentary that's playful and in character.
- ${languageInstruction}

Respond with ONLY valid JSON in this exact structure:
{
  "compatibility_score": 78,
  "overall_analysis": "Comprehensive 3-4 paragraph analysis of the MBTI pairing, focusing on cognitive function dynamics...",
  "communication_style": "How these types communicate, potential misunderstandings, and tips for better communication...",
  "conflict_approach": "How each type handles conflict, common friction patterns, and resolution strategies...",
  "love_language_match": "How each type expresses and receives love, potential gaps, and how to bridge them...",
  "strengths": "The strongest aspects of this pairing and what they uniquely bring to each other...",
  "growth_areas": "Areas where this couple can grow together, including shadow function awareness...",
  "date_suggestions": [
    "Specific date idea tailored to this MBTI pairing",
    "Another date suggestion",
    "Third suggestion"
  ],
  "pet_commentary": "A brief, playful comment from the couple's pet about their MBTI types..."
}`;

    const aiResponse = await callAI({
      systemPrompt,
      messages: [
        {
          role: 'user',
          content: `Please analyze the MBTI compatibility between ${normalizedUserMbti} and ${normalizedPartnerMbti}.`,
        },
      ],
      coupleId,
      feature: FEATURE,
      maxTokens: 2048,
    });

    // Parse the JSON response
    let analysisData: Record<string, unknown>;
    try {
      const cleaned = aiResponse.content
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      analysisData = JSON.parse(cleaned);
    } catch {
      console.error('Failed to parse MBTI analysis JSON:', aiResponse.content);
      analysisData = {
        compatibility_score: null,
        overall_analysis: aiResponse.content.substring(0, 3000),
        communication_style: null,
        conflict_approach: null,
        love_language_match: null,
        strengths: null,
        growth_areas: null,
        date_suggestions: [],
        pet_commentary: null,
      };
    }

    // Clamp compatibility score
    if (typeof analysisData.compatibility_score === 'number') {
      analysisData.compatibility_score = Math.max(
        0,
        Math.min(100, analysisData.compatibility_score),
      );
    }

    // Ensure date_suggestions is an array
    if (!Array.isArray(analysisData.date_suggestions)) {
      analysisData.date_suggestions = [];
    }

    // Save to database
    const { data: savedAnalysis, error: insertError } = await supabaseClient
      .from('mbti_analyses')
      .insert({
        couple_id: coupleId,
        user_a_mbti: normalizedUserMbti,
        user_b_mbti: normalizedPartnerMbti,
        compatibility_score: analysisData.compatibility_score ?? null,
        overall_analysis: analysisData.overall_analysis ?? '',
        communication_style: analysisData.communication_style ?? null,
        conflict_approach: analysisData.conflict_approach ?? null,
        love_language_match: analysisData.love_language_match ?? null,
        strengths: analysisData.strengths ?? null,
        growth_areas: analysisData.growth_areas ?? null,
        date_suggestions: analysisData.date_suggestions,
        pet_commentary: analysisData.pet_commentary ?? null,
        model_used: aiResponse.model,
        language,
      })
      .select('*')
      .single();

    if (insertError) {
      console.error('Error saving MBTI analysis:', insertError);
      return errorResponse('Failed to save MBTI analysis', 500);
    }

    // Log usage (reuse pet_comment column for simplicity)
    await logAIUsage(
      supabaseClient,
      userId,
      FEATURE,
      aiResponse.tokensInput,
      aiResponse.tokensOutput,
    );

    return jsonResponse({
      analysis: formatAnalysisResponse(savedAnalysis),
      isExisting: false,
    });
  } catch (err) {
    console.error('MBTI analysis error:', err);
    return errorResponse(
      err instanceof Error ? err.message : 'Internal server error',
      500,
    );
  }
});

// --- Helper Functions ---

function formatAnalysisResponse(
  analysis: Record<string, unknown>,
): Record<string, unknown> {
  return {
    id: analysis.id,
    userAMbti: analysis.user_a_mbti,
    userBMbti: analysis.user_b_mbti,
    compatibilityScore: analysis.compatibility_score,
    overallAnalysis: analysis.overall_analysis,
    communicationStyle: analysis.communication_style,
    conflictApproach: analysis.conflict_approach,
    loveLanguageMatch: analysis.love_language_match,
    strengths: analysis.strengths,
    growthAreas: analysis.growth_areas,
    dateSuggestions: analysis.date_suggestions,
    petCommentary: analysis.pet_commentary,
    createdAt: analysis.created_at,
  };
}

/**
 * Returns a formatted string of cognitive function stacks for both MBTI types.
 */
function getCognitiveFunctions(typeA: string, typeB: string): string {
  const stacks: Record<string, string[]> = {
    INTJ: ['Ni (Introverted Intuition)', 'Te (Extraverted Thinking)', 'Fi (Introverted Feeling)', 'Se (Extraverted Sensing)'],
    INTP: ['Ti (Introverted Thinking)', 'Ne (Extraverted Intuition)', 'Si (Introverted Sensing)', 'Fe (Extraverted Feeling)'],
    ENTJ: ['Te (Extraverted Thinking)', 'Ni (Introverted Intuition)', 'Se (Extraverted Sensing)', 'Fi (Introverted Feeling)'],
    ENTP: ['Ne (Extraverted Intuition)', 'Ti (Introverted Thinking)', 'Fe (Extraverted Feeling)', 'Si (Introverted Sensing)'],
    INFJ: ['Ni (Introverted Intuition)', 'Fe (Extraverted Feeling)', 'Ti (Introverted Thinking)', 'Se (Extraverted Sensing)'],
    INFP: ['Fi (Introverted Feeling)', 'Ne (Extraverted Intuition)', 'Si (Introverted Sensing)', 'Te (Extraverted Thinking)'],
    ENFJ: ['Fe (Extraverted Feeling)', 'Ni (Introverted Intuition)', 'Se (Extraverted Sensing)', 'Ti (Introverted Thinking)'],
    ENFP: ['Ne (Extraverted Intuition)', 'Fi (Introverted Feeling)', 'Te (Extraverted Thinking)', 'Si (Introverted Sensing)'],
    ISTJ: ['Si (Introverted Sensing)', 'Te (Extraverted Thinking)', 'Fi (Introverted Feeling)', 'Ne (Extraverted Intuition)'],
    ISFJ: ['Si (Introverted Sensing)', 'Fe (Extraverted Feeling)', 'Ti (Introverted Thinking)', 'Ne (Extraverted Intuition)'],
    ESTJ: ['Te (Extraverted Thinking)', 'Si (Introverted Sensing)', 'Ne (Extraverted Intuition)', 'Fi (Introverted Feeling)'],
    ESFJ: ['Fe (Extraverted Feeling)', 'Si (Introverted Sensing)', 'Ne (Extraverted Intuition)', 'Ti (Introverted Thinking)'],
    ISTP: ['Ti (Introverted Thinking)', 'Se (Extraverted Sensing)', 'Ni (Introverted Intuition)', 'Fe (Extraverted Feeling)'],
    ISFP: ['Fi (Introverted Feeling)', 'Se (Extraverted Sensing)', 'Ni (Introverted Intuition)', 'Te (Extraverted Thinking)'],
    ESTP: ['Se (Extraverted Sensing)', 'Ti (Introverted Thinking)', 'Fe (Extraverted Feeling)', 'Ni (Introverted Intuition)'],
    ESFP: ['Se (Extraverted Sensing)', 'Fi (Introverted Feeling)', 'Te (Extraverted Thinking)', 'Ni (Introverted Intuition)'],
  };

  const stackA = stacks[typeA] ?? ['Unknown'];
  const stackB = stacks[typeB] ?? ['Unknown'];

  return `${typeA} Cognitive Stack:
  1. Dominant: ${stackA[0]}
  2. Auxiliary: ${stackA[1]}
  3. Tertiary: ${stackA[2]}
  4. Inferior: ${stackA[3]}

${typeB} Cognitive Stack:
  1. Dominant: ${stackB[0]}
  2. Auxiliary: ${stackB[1]}
  3. Tertiary: ${stackB[2]}
  4. Inferior: ${stackB[3]}`;
}
