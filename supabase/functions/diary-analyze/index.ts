// ============================================================================
// Diary AI Analysis Edge Function
// Analyzes a diary entry for sentiment, generates a summary and tags.
//
// POST /diary-analyze
// Body: { diaryId, content, language? }
// Returns: { sentiment, summary, tags, petComment }
// ============================================================================

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { authenticateRequest, AuthContext } from '../_shared/auth.ts';
import { callAI, logAIUsage } from '../_shared/ai-client.ts';
import { buildCoupleContext } from '../_shared/context-builder.ts';
import { checkUsageLimit } from '../_shared/usage-guard.ts';

const FEATURE = 'diary_analysis';

interface DiaryAnalyzeRequest {
  diaryId: string;
  content: string;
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
    const body: DiaryAnalyzeRequest = await req.json();
    const { diaryId, content, language = 'en' } = body;

    if (!diaryId || !content) {
      return errorResponse('Missing required fields: diaryId, content');
    }

    if (content.length > 10000) {
      return errorResponse('Content too long. Maximum 10000 characters.');
    }

    // Verify the diary belongs to the user
    const { data: diary } = await supabaseClient
      .from('diaries')
      .select('id, couple_id, author_id')
      .eq('id', diaryId)
      .single();

    if (!diary) {
      return errorResponse('Diary entry not found', 404);
    }

    if (diary.author_id !== userId) {
      return errorResponse('Not authorized to analyze this diary', 403);
    }

    // Check premium status
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('is_premium')
      .eq('id', userId)
      .single();

    // Check usage limit
    const usageCheck = await checkUsageLimit(
      userId,
      FEATURE,
      profile?.is_premium ?? false,
      supabaseClient,
    );

    if (!usageCheck.allowed) {
      return errorResponse(
        'Daily diary analysis limit reached. Upgrade to Premium for unlimited analysis.',
        429,
        { remaining: usageCheck.remaining, limit: usageCheck.limit },
      );
    }

    // Build couple context for the pet comment
    const context = await buildCoupleContext(diary.couple_id, supabaseClient);

    // Build language instruction
    const languageInstruction = {
      ko: '분석 결과를 한국어로 작성해. 일기 내용에 대한 공감하는 어조를 유지해.',
      ja: '分析結果を日本語で作成してください。日記の内容に共感する口調を維持してください。',
      en: 'Write the analysis in English. Maintain an empathetic tone.',
    }[language] ?? 'Write the analysis in English. Maintain an empathetic tone.';

    const systemPrompt = `You are an empathetic diary analyst for a couple's shared journal app.
You also channel the voice of their pet companion to leave a caring comment.

## The Couple
${context.coupleProfile}

## Their Pet
${context.petPersonality}

## Instructions
Analyze the following diary entry and return a JSON response with:
1. "sentiment" - a float from -1.0 (very negative) to 1.0 (very positive)
2. "summary" - a concise 1-2 sentence summary of the entry's essence
3. "tags" - an array of 2-5 relevant tags (e.g., ["date", "happy", "food", "travel"])
4. "petComment" - a short, in-character comment from the pet (1-2 sentences, warm and supportive)

The tags should be lowercase single words or short phrases that categorize the entry.
The pet comment should reflect the pet's personality traits.

${languageInstruction}

Respond with ONLY valid JSON. No markdown, no explanation.

Example response:
{
  "sentiment": 0.7,
  "summary": "A lovely date at the new Italian restaurant downtown.",
  "tags": ["date", "food", "happy", "restaurant"],
  "petComment": "Sounds like you two had an amazing time! Save some pasta for me next time!"
}`;

    const aiResponse = await callAI({
      systemPrompt,
      messages: [
        {
          role: 'user',
          content: `Please analyze this diary entry:\n\n${content}`,
        },
      ],
      coupleId: diary.couple_id,
      feature: FEATURE,
      maxTokens: 512,
    });

    // Parse the response
    let analysisData: {
      sentiment: number;
      summary: string;
      tags: string[];
      petComment: string;
    };

    try {
      const cleaned = aiResponse.content
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      analysisData = JSON.parse(cleaned);
    } catch {
      console.error(
        'Failed to parse diary analysis JSON:',
        aiResponse.content,
      );
      // Fallback
      analysisData = {
        sentiment: 0,
        summary: 'Analysis could not be completed.',
        tags: [],
        petComment: '',
      };
    }

    // Clamp sentiment to valid range
    analysisData.sentiment = Math.max(
      -1,
      Math.min(1, analysisData.sentiment ?? 0),
    );

    // Ensure tags is an array of strings
    if (!Array.isArray(analysisData.tags)) {
      analysisData.tags = [];
    }
    analysisData.tags = analysisData.tags
      .filter((t): t is string => typeof t === 'string')
      .slice(0, 5);

    // Update the diary record with AI analysis fields
    const { error: updateError } = await supabaseClient
      .from('diaries')
      .update({
        ai_sentiment: analysisData.sentiment,
        ai_summary: analysisData.summary,
        ai_tags: analysisData.tags,
        pet_comment: analysisData.petComment || null,
      })
      .eq('id', diaryId);

    if (updateError) {
      console.error('Error updating diary with analysis:', updateError);
      // Don't fail the whole request -- return the analysis anyway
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
      sentiment: analysisData.sentiment,
      summary: analysisData.summary,
      tags: analysisData.tags,
      petComment: analysisData.petComment,
      usage: {
        remaining: usageCheck.remaining - 1,
        limit: usageCheck.limit,
      },
    });
  } catch (err) {
    console.error('Diary analysis error:', err);
    return errorResponse(
      err instanceof Error ? err.message : 'Internal server error',
      500,
    );
  }
});
