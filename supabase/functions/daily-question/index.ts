// ============================================================================
// Daily Question Generator Edge Function
// Generates a contextual daily question for the couple using AI.
//
// POST /daily-question
// Body: { coupleId, language? }
// Returns: { question, questionId, category }
// ============================================================================

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { authenticateRequest, AuthContext } from '../_shared/auth.ts';
import { callAI, logAIUsage } from '../_shared/ai-client.ts';
import { buildCoupleContext } from '../_shared/context-builder.ts';
import { checkUsageLimit } from '../_shared/usage-guard.ts';

const FEATURE = 'daily_question';

const CATEGORIES = [
  'emotions',
  'memories',
  'future',
  'values',
  'daily',
  'spicy',
  'deep',
  'fun',
] as const;

interface DailyQuestionRequest {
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
    const body: DailyQuestionRequest = await req.json();
    const { coupleId, language = 'en' } = body;

    if (!coupleId) {
      return errorResponse('Missing required field: coupleId');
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

    // Check if question already exists for today
    const today = new Date().toISOString().split('T')[0];
    const { data: existingQuestion } = await supabaseClient
      .from('daily_questions')
      .select('id, question_text, category')
      .eq('couple_id', coupleId)
      .eq('question_date', today)
      .maybeSingle();

    if (existingQuestion) {
      return jsonResponse({
        question: existingQuestion.question_text,
        questionId: existingQuestion.id,
        category: existingQuestion.category,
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
        'Daily question limit reached.',
        429,
        { remaining: usageCheck.remaining, limit: usageCheck.limit },
      );
    }

    // Build couple context
    const context = await buildCoupleContext(coupleId, supabaseClient);

    // Fetch recent questions to avoid repeats
    const { data: recentQuestions } = await supabaseClient
      .from('daily_questions')
      .select('question_text, category')
      .eq('couple_id', coupleId)
      .order('question_date', { ascending: false })
      .limit(14);

    const recentQuestionTexts = (recentQuestions ?? [])
      .map((q: { question_text: string }) => `- "${q.question_text}"`)
      .join('\n');

    const recentCategories = (recentQuestions ?? [])
      .slice(0, 3)
      .map((q: { category: string }) => q.category);

    // Pick a category that hasn't appeared recently
    const availableCategories = CATEGORIES.filter(
      (c) => !recentCategories.includes(c),
    );
    const targetCategory =
      availableCategories[
        Math.floor(Math.random() * availableCategories.length)
      ] ?? CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];

    // Build language instruction
    const languageInstruction = {
      ko: '질문을 한국어로 작성해줘. 커플 사이에서 자연스러운 표현을 사용해.',
      ja: '質問を日本語で作成してください。カップル間で自然な表現を使ってください。',
      en: 'Write the question in natural English.',
    }[language] ?? 'Write the question in natural English.';

    const systemPrompt = `You are a relationship coach generating a daily conversation question for a couple.

## The Couple
${context.coupleProfile}

## Their Recent Life
${context.recentHistory}

## Instructions
- Generate exactly ONE question in the "${targetCategory}" category.
- The question should spark meaningful conversation between the partners.
- Make it personal and contextual when possible (reference their interests, MBTI, relationship stage).
- Avoid questions similar to these recent ones:
${recentQuestionTexts || '(no recent questions)'}
- Keep the question concise (1-2 sentences max).
- ${languageInstruction}

## Category Descriptions
- emotions: feelings, emotional needs, love languages
- memories: shared experiences, nostalgia, relationship milestones
- future: dreams, goals, plans together
- values: beliefs, priorities, what matters most
- daily: everyday life, routines, small moments
- spicy: flirty, romantic, intimate (keep tasteful)
- deep: philosophical, existential, meaning of life
- fun: silly, hypothetical, would-you-rather style

Respond with ONLY the question text. No preamble, no explanation.`;

    const aiResponse = await callAI({
      systemPrompt,
      messages: [{ role: 'user', content: 'Generate today\'s question.' }],
      coupleId,
      feature: FEATURE,
      maxTokens: 256,
    });

    const questionText = aiResponse.content.trim().replace(/^["']|["']$/g, '');

    // Save to database
    const { data: savedQuestion, error: insertError } = await supabaseClient
      .from('daily_questions')
      .insert({
        couple_id: coupleId,
        question_text: questionText,
        category: targetCategory,
        question_date: today,
        is_ai_generated: true,
      })
      .select('id')
      .single();

    if (insertError) {
      console.error('Error saving daily question:', insertError);
      // If it's a unique constraint violation, the question was already created
      // by a concurrent request; fetch it instead
      if (insertError.code === '23505') {
        const { data: concurrent } = await supabaseClient
          .from('daily_questions')
          .select('id, question_text, category')
          .eq('couple_id', coupleId)
          .eq('question_date', today)
          .single();

        if (concurrent) {
          return jsonResponse({
            question: concurrent.question_text,
            questionId: concurrent.id,
            category: concurrent.category,
            isExisting: true,
          });
        }
      }
      return errorResponse('Failed to save question', 500);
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
      question: questionText,
      questionId: savedQuestion.id,
      category: targetCategory,
      isExisting: false,
    });
  } catch (err) {
    console.error('Daily question error:', err);
    return errorResponse(
      err instanceof Error ? err.message : 'Internal server error',
      500,
    );
  }
});
