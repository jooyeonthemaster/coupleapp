// ============================================================================
// Conflict Verdict Edge Function
// AI judge that renders a verdict on couple conflicts using rich context.
//
// POST /conflict-verdict
// Body: { conflictId, language? }
// Returns: { verdict }
// ============================================================================

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { authenticateRequest, AuthContext } from '../_shared/auth.ts';
import { callAI, logAIUsage } from '../_shared/ai-client.ts';
import { buildCoupleContext } from '../_shared/context-builder.ts';
import { checkUsageLimit } from '../_shared/usage-guard.ts';

const FEATURE = 'conflict_judge';

interface ConflictVerdictRequest {
  conflictId: string;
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
    const body: ConflictVerdictRequest = await req.json();
    const { conflictId, language = 'en' } = body;

    if (!conflictId) {
      return errorResponse('Missing required field: conflictId');
    }

    // Fetch the conflict with both partners' perspectives
    const { data: conflict, error: conflictError } = await supabaseClient
      .from('conflicts')
      .select(`
        id, couple_id, initiator_id, title, description, category, status,
        user_a_feeling, user_a_want, user_a_compromise,
        user_b_feeling, user_b_want, user_b_compromise
      `)
      .eq('id', conflictId)
      .single();

    if (conflictError || !conflict) {
      return errorResponse('Conflict not found', 404);
    }

    // Verify user belongs to this couple
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('is_premium, couple_id')
      .eq('id', userId)
      .single();

    if (!profile || profile.couple_id !== conflict.couple_id) {
      return errorResponse('User does not belong to this couple', 403);
    }

    // Check if already judged
    if (conflict.status === 'resolved' && conflict.ai_verdict) {
      // Return the existing verdict rather than generating a new one
      return jsonResponse({
        verdict: {
          conflictId: conflict.id,
          status: conflict.status,
          aiAnalysis: conflict.ai_analysis,
          aiVerdict: conflict.ai_verdict,
          aiVerdictReasoning: conflict.ai_verdict_reasoning,
          aiSuggestion: conflict.ai_suggestion,
          petComment: conflict.pet_comment,
        },
        isExisting: true,
      });
    }

    // Check usage limit (monthly)
    const usageCheck = await checkUsageLimit(
      userId,
      FEATURE,
      profile.is_premium,
      supabaseClient,
    );

    if (!usageCheck.allowed) {
      return errorResponse(
        'Monthly conflict mediation limit reached. Upgrade to Premium for unlimited mediations.',
        429,
        { remaining: usageCheck.remaining, limit: usageCheck.limit },
      );
    }

    // Fetch all conflict messages (both sides' arguments)
    const { data: messages } = await supabaseClient
      .from('conflict_messages')
      .select('sender_id, role, content, message_type, created_at')
      .eq('conflict_id', conflictId)
      .order('created_at', { ascending: true });

    // Build rich context
    const context = await buildCoupleContext(conflict.couple_id, supabaseClient);

    // Fetch partner names for the verdict
    const { data: couple } = await supabaseClient
      .from('couples')
      .select(`
        user1_id,
        user1:profiles!couples_user1_id_fkey(id, display_name),
        user2:profiles!couples_user2_id_fkey(id, display_name)
      `)
      .eq('id', conflict.couple_id)
      .single();

    const partnerAName = couple?.user1?.display_name ?? 'Partner A';
    const partnerBName = couple?.user2?.display_name ?? 'Partner B';
    const isInitiatorUserA = couple?.user1_id === conflict.initiator_id;

    // Fetch past resolved conflicts for pattern awareness
    const { data: pastConflicts } = await supabaseClient
      .from('conflicts')
      .select('title, category, ai_verdict, resolved_at')
      .eq('couple_id', conflict.couple_id)
      .eq('status', 'resolved')
      .neq('id', conflictId)
      .order('resolved_at', { ascending: false })
      .limit(5);

    // Build the conversation log from messages
    const conversationLog = (messages ?? [])
      .map((msg: Record<string, unknown>) => {
        const senderLabel = msg.role === 'user_a' ? partnerAName : partnerBName;
        return `[${senderLabel} - ${msg.message_type}]: ${msg.content}`;
      })
      .join('\n');

    // Past conflict patterns
    const pastConflictContext = (pastConflicts ?? []).length > 0
      ? (pastConflicts ?? [])
          .map((pc: Record<string, unknown>) =>
            `- "${pc.title}" (${pc.category}): Verdict: ${(pc.ai_verdict as string)?.substring(0, 100) ?? 'N/A'}`,
          )
          .join('\n')
      : 'No previous resolved conflicts.';

    // Build language instruction
    const languageInstruction = {
      ko: '반드시 한국어로 작성해. 공정하면서도 따뜻한 중재자의 어조를 사용해.',
      ja: '必ず日本語で作成してください。公正でありながら温かい調停者の口調を使ってください。',
      en: 'Write in a fair, warm, yet firm mediator tone.',
    }[language] ?? 'Write in a fair, warm, yet firm mediator tone.';

    const systemPrompt = `You are a wise, fair, and emotionally intelligent relationship mediator with the personality of this couple's pet companion.

## Your Pet Personality
${context.petPersonality}

## The Couple
${context.coupleProfile}

## Couple Destiny Context
${context.destinyContext}

## Past Conflict Patterns
${pastConflictContext}

## Current Conflict
Title: "${conflict.title}"
Category: ${conflict.category ?? 'unspecified'}
Description: ${conflict.description ?? 'No description provided.'}
Initiated by: ${isInitiatorUserA ? partnerAName : partnerBName}

## ${partnerAName}'s Perspective
Feeling: ${conflict.user_a_feeling ?? 'Not shared'}
Want: ${conflict.user_a_want ?? 'Not shared'}
Compromise: ${conflict.user_a_compromise ?? 'Not shared'}

## ${partnerBName}'s Perspective
Feeling: ${conflict.user_b_feeling ?? 'Not shared'}
Want: ${conflict.user_b_want ?? 'Not shared'}
Compromise: ${conflict.user_b_compromise ?? 'Not shared'}

## Conversation Log
${conversationLog || 'No messages exchanged yet.'}

## Instructions
As the couple's pet mediator, provide a fair and insightful verdict on this conflict.
- Be balanced and empathetic to BOTH sides.
- Acknowledge each person's feelings as valid.
- If one person is clearly more at fault, say so gently but honestly.
- Consider the couple's past conflict patterns and destiny context.
- Provide concrete, actionable resolution steps.
- Keep your pet's personality voice throughout (warm, caring, occasionally sassy).
- The verdict_winner should be "A", "B", or "both" (for shared responsibility).
- ${languageInstruction}

Respond with ONLY valid JSON in this exact structure:
{
  "verdict_summary": "A concise 2-3 sentence verdict summary...",
  "verdict_winner": "A or B or both",
  "user_a_analysis": "Analysis of ${partnerAName}'s position, feelings, and behavior...",
  "user_b_analysis": "Analysis of ${partnerBName}'s position, feelings, and behavior...",
  "verdict_text": "Detailed 3-5 paragraph verdict explaining the reasoning, delivered in the pet's voice...",
  "resolution_suggestion": "Concrete steps both partners should take to resolve this and prevent recurrence...",
  "pet_comment": "A brief final comment from the pet, supportive and encouraging...",
  "pattern_observation": "Any recurring pattern noticed from past conflicts, or null if none..."
}`;

    // Update conflict status to 'judging' before calling AI
    await supabaseClient
      .from('conflicts')
      .update({ status: 'judging' })
      .eq('id', conflictId);

    const aiResponse = await callAI({
      systemPrompt,
      messages: [
        {
          role: 'user',
          content: 'Please review all the evidence and render your verdict on this conflict.',
        },
      ],
      coupleId: conflict.couple_id,
      feature: FEATURE,
      maxTokens: 2048,
    });

    // Parse the JSON response
    let verdictData: Record<string, unknown>;
    try {
      const cleaned = aiResponse.content
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      verdictData = JSON.parse(cleaned);
    } catch {
      console.error('Failed to parse conflict verdict JSON:', aiResponse.content);
      verdictData = {
        verdict_summary: aiResponse.content.substring(0, 500),
        verdict_winner: 'both',
        user_a_analysis: null,
        user_b_analysis: null,
        verdict_text: aiResponse.content.substring(0, 3000),
        resolution_suggestion: null,
        pet_comment: null,
        pattern_observation: null,
      };
    }

    // Update the conflict with the verdict
    const { error: updateError } = await supabaseClient
      .from('conflicts')
      .update({
        status: 'resolved',
        ai_analysis: `${partnerAName}: ${verdictData.user_a_analysis ?? ''}\n\n${partnerBName}: ${verdictData.user_b_analysis ?? ''}`,
        ai_verdict: verdictData.verdict_text ?? '',
        ai_verdict_reasoning: verdictData.verdict_summary ?? '',
        ai_suggestion: verdictData.resolution_suggestion ?? '',
        pet_comment: verdictData.pet_comment ?? null,
        model_used: aiResponse.model,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', conflictId);

    if (updateError) {
      console.error('Error updating conflict with verdict:', updateError);
      // Revert status on failure
      await supabaseClient
        .from('conflicts')
        .update({ status: 'in_progress' })
        .eq('id', conflictId);
      return errorResponse('Failed to save verdict', 500);
    }

    // Insert the verdict as a message in the conflict thread
    await supabaseClient.from('conflict_messages').insert({
      conflict_id: conflictId,
      sender_id: userId,
      role: 'mediator',
      content: verdictData.verdict_text ?? '',
      message_type: 'verdict',
      is_ai_generated: true,
    });

    // Insert the pet comment as a separate message
    if (verdictData.pet_comment) {
      await supabaseClient.from('conflict_messages').insert({
        conflict_id: conflictId,
        sender_id: userId,
        role: 'pet',
        content: verdictData.pet_comment as string,
        message_type: 'pet_comment',
        is_ai_generated: true,
      });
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
      verdict: {
        conflictId,
        verdictSummary: verdictData.verdict_summary,
        verdictWinner: verdictData.verdict_winner,
        userAAnalysis: verdictData.user_a_analysis,
        userBAnalysis: verdictData.user_b_analysis,
        verdictText: verdictData.verdict_text,
        resolutionSuggestion: verdictData.resolution_suggestion,
        petComment: verdictData.pet_comment,
        patternObservation: verdictData.pattern_observation,
      },
      usage: {
        remaining: usageCheck.remaining - 1,
        limit: usageCheck.limit,
      },
    });
  } catch (err) {
    console.error('Conflict verdict error:', err);
    return errorResponse(
      err instanceof Error ? err.message : 'Internal server error',
      500,
    );
  }
});
