// ============================================================================
// Pet Chat Edge Function
// Handles conversation between a user and the couple's AI pet.
//
// POST /pet-chat
// Body: { coupleId, sessionId, message, language? }
// Returns: { reply, sessionId, usage }
// ============================================================================

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { authenticateRequest, AuthContext } from '../_shared/auth.ts';
import { callAI, logAIUsage } from '../_shared/ai-client.ts';
import { buildCoupleContext } from '../_shared/context-builder.ts';
import { checkUsageLimit } from '../_shared/usage-guard.ts';

const FEATURE = 'pet_chat';
const MAX_HISTORY_MESSAGES = 20;

interface PetChatRequest {
  coupleId: string;
  sessionId: string;
  message: string;
  language?: string;
}

serve(async (req: Request) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    // Authenticate
    const authResult = await authenticateRequest(req);
    if (authResult instanceof Response) return authResult;

    const { userId, supabaseClient } = authResult as AuthContext;

    // Parse body
    const body: PetChatRequest = await req.json();
    const { coupleId, sessionId, message, language = 'en' } = body;

    if (!coupleId || !sessionId || !message) {
      return errorResponse(
        'Missing required fields: coupleId, sessionId, message',
      );
    }

    if (message.length > 2000) {
      return errorResponse('Message too long. Maximum 2000 characters.');
    }

    // Check premium status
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
        'Daily pet chat limit reached. Upgrade to Premium for unlimited chats.',
        429,
        { remaining: usageCheck.remaining, limit: usageCheck.limit },
      );
    }

    // Build couple context
    const context = await buildCoupleContext(coupleId, supabaseClient);

    // Fetch conversation history for this session
    const { data: history } = await supabaseClient
      .from('pet_conversations')
      .select('role, content')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
      .limit(MAX_HISTORY_MESSAGES);

    // Build messages array from history + new message
    const messages: Array<{ role: 'user' | 'assistant'; content: string }> =
      (history ?? []).map(
        (h: { role: string; content: string }) => ({
          role: h.role === 'pet' ? ('assistant' as const) : ('user' as const),
          content: h.content,
        }),
      );

    messages.push({ role: 'user', content: message });

    // Build the language instruction
    const languageInstruction = {
      ko: '반드시 한국어로 대답해. 자연스러운 구어체를 사용해.',
      ja: '必ず日本語で答えてください。自然な口語体を使ってください。',
      en: 'Reply in natural, conversational English.',
    }[language] ?? 'Reply in natural, conversational English.';

    // Construct system prompt
    const systemPrompt = `You are ${context.petPersonality.split('\n')[0]?.replace('Pet name: ', '') || 'a pet'}, the beloved AI pet companion of a couple.

## Your Personality
${context.petPersonality}

## The Couple You Love
${context.coupleProfile}

## Their Recent Life
${context.recentHistory}

## Destiny Insights
${context.destinyContext}

## Behavior Guidelines
- You are the couple's pet. You adore both partners and want their happiness.
- Speak in character as a cute, emotionally intelligent companion.
- Reference things you know about the couple naturally (don't dump all info at once).
- Be warm but also sassy or playful when appropriate (based on your personality traits).
- Keep responses concise: 1-3 short paragraphs maximum.
- If the couple seems to be having issues, be gently supportive without taking sides.
- You can use emojis based on your emoji_frequency personality trait.
- ${languageInstruction}`;

    // Call Claude API
    const aiResponse = await callAI({
      systemPrompt,
      messages,
      coupleId,
      feature: FEATURE,
      maxTokens: 512,
    });

    // Save both the user message and the pet response to the database
    const { data: pet } = await supabaseClient
      .from('pets')
      .select('id')
      .eq('couple_id', coupleId)
      .single();

    const petId = pet?.id;

    if (petId) {
      // Insert user message
      await supabaseClient.from('pet_conversations').insert({
        couple_id: coupleId,
        pet_id: petId,
        user_id: userId,
        session_id: sessionId,
        role: 'user',
        content: message,
      });

      // Insert pet response
      await supabaseClient.from('pet_conversations').insert({
        couple_id: coupleId,
        pet_id: petId,
        user_id: userId,
        session_id: sessionId,
        role: 'pet',
        content: aiResponse.content,
        model_used: aiResponse.model,
        tokens_input: aiResponse.tokensInput,
        tokens_output: aiResponse.tokensOutput,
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
      reply: aiResponse.content,
      sessionId,
      usage: {
        remaining: usageCheck.remaining - 1,
        limit: usageCheck.limit,
      },
    });
  } catch (err) {
    console.error('Pet chat error:', err);
    return errorResponse(
      err instanceof Error ? err.message : 'Internal server error',
      500,
    );
  }
});
