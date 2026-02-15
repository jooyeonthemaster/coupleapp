// ============================================================================
// Palm Reading Edge Function
// Analyzes a user's palm photo using Claude Vision for palmistry reading.
//
// POST /palm-reading
// Body: { coupleId, imageBase64, handType?, mediaType?, language? }
// Returns: { reading }
// ============================================================================

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { authenticateRequest, AuthContext } from '../_shared/auth.ts';
import { logAIUsage } from '../_shared/ai-client.ts';
import { checkUsageLimit } from '../_shared/usage-guard.ts';

const FEATURE = 'palm_reading';
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

interface PalmReadingRequest {
  coupleId: string;
  imageBase64: string;
  handType?: 'left' | 'right';
  mediaType?: string;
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
    const body: PalmReadingRequest = await req.json();
    const {
      coupleId,
      imageBase64,
      handType = 'right',
      mediaType = 'image/jpeg',
      language = 'en',
    } = body;

    if (!coupleId || !imageBase64) {
      return errorResponse(
        'Missing required fields: coupleId, imageBase64',
      );
    }

    // Validate image size
    const estimatedBytes = (imageBase64.length * 3) / 4;
    if (estimatedBytes > MAX_IMAGE_SIZE_BYTES) {
      return errorResponse(
        `Image too large. Maximum size is ${MAX_IMAGE_SIZE_BYTES / 1024 / 1024}MB.`,
      );
    }

    // Verify user belongs to couple and get premium status
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('is_premium, couple_id, display_name')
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
        'Daily palm reading limit reached. Upgrade to Premium for unlimited readings.',
        429,
        { remaining: usageCheck.remaining, limit: usageCheck.limit },
      );
    }

    // Build language instruction
    const languageInstruction = {
      ko: '반드시 한국어로 작성해. 손금 풀이에 어울리는 신비롭고 깊이 있는 어조를 사용해.',
      ja: '必ず日本語で作成してください。手相占いにふさわしい神秘的で深みのある口調を使ってください。',
      en: 'Write in a mystical, insightful tone befitting palm reading.',
    }[language] ?? 'Write in a mystical, insightful tone befitting palm reading.';

    const handContext = handType === 'left'
      ? 'This is the LEFT hand (passive hand), which reveals innate potential and inherited traits.'
      : 'This is the RIGHT hand (dominant hand), which reveals the life being actively shaped by choices.';

    const systemPrompt = `You are a master palmist specializing in both Eastern and Western palm reading traditions.
You analyze palm lines, mounts, and hand shape to reveal personality, destiny, and love fortune.

## Hand Context
${handContext}

## Important Guidelines
- Analyze the major palm lines visible in the image.
- Focus on: Heart Line, Head Line, Life Line, Fate Line, and Marriage/Love Line.
- Also analyze hand shape, finger proportions, and mounts if visible.
- Frame everything constructively and with warmth.
- Relate all findings to love, relationships, and compatibility.
- If a line is not clearly visible, note that gracefully.
- ${languageInstruction}

Respond with ONLY valid JSON in this exact structure:
{
  "overall_reading": "Comprehensive 3-4 paragraph palm reading overview...",
  "heart_line": "Detailed analysis of the heart line and what it reveals about love style...",
  "head_line": "Analysis of the head line and intellectual/decision-making style...",
  "life_line": "Analysis of the life line and vitality/life path...",
  "fate_line": "Analysis of the fate line and career/life direction...",
  "marriage_line": "Analysis of the marriage/love line(s) and relationship destiny...",
  "love_insights": "Specific insights about this person's love life and relationship patterns...",
  "compatibility_note": "What kind of partner's palm would complement this one...",
  "hand_shape_analysis": "Analysis of overall hand shape and what it reveals...",
  "special_markings": "Any notable special markings, crosses, stars, or islands observed..."
}`;

    // Call Claude Vision API directly
    const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY not configured');
    }

    const visionRequestBody = {
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mediaType,
                data: imageBase64,
              },
            },
            {
              type: 'text',
              text: `Please analyze this ${handType} palm and provide a detailed palmistry reading.`,
            },
          ],
        },
      ],
    };

    const visionResponse = await fetch(
      'https://api.anthropic.com/v1/messages',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify(visionRequestBody),
      },
    );

    if (!visionResponse.ok) {
      const errorBody = await visionResponse.text();
      console.error(`Claude Vision API error [${visionResponse.status}]:`, errorBody);
      throw new Error(`Claude Vision API returned ${visionResponse.status}`);
    }

    const visionData = await visionResponse.json();
    const textBlock = visionData.content?.find(
      (block: { type: string }) => block.type === 'text',
    );

    if (!textBlock) {
      throw new Error('No text content in Claude Vision response');
    }

    const tokensInput = visionData.usage?.input_tokens ?? 0;
    const tokensOutput = visionData.usage?.output_tokens ?? 0;

    // Parse the JSON response
    let readingData: Record<string, unknown>;
    try {
      const cleaned = textBlock.text
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      readingData = JSON.parse(cleaned);
    } catch {
      console.error('Failed to parse palm reading JSON:', textBlock.text);
      readingData = {
        overall_reading: textBlock.text.substring(0, 3000),
        heart_line: null,
        head_line: null,
        life_line: null,
        fate_line: null,
        marriage_line: null,
        love_insights: null,
        compatibility_note: null,
      };
    }

    // Save TEXT ONLY to palm_readings table (NO image storage)
    const { data: savedReading, error: insertError } = await supabaseClient
      .from('palm_readings')
      .insert({
        couple_id: coupleId,
        user_id: userId,
        photo_url: 'analyzed_in_memory',  // No image stored for privacy
        hand_type: handType,
        overall_reading: readingData.overall_reading ?? '',
        life_line: readingData.life_line ?? null,
        heart_line: readingData.heart_line ?? null,
        head_line: readingData.head_line ?? null,
        fate_line: readingData.fate_line ?? null,
        marriage_line: readingData.marriage_line ?? null,
        love_insights: readingData.love_insights ?? null,
        compatibility_note: readingData.compatibility_note ?? null,
        model_used: 'claude-sonnet-4-20250514',
        language,
      })
      .select('id, created_at')
      .single();

    if (insertError) {
      console.error('Error saving palm reading:', insertError);
      return errorResponse('Failed to save palm reading', 500);
    }

    // Log usage
    await logAIUsage(supabaseClient, userId, FEATURE, tokensInput, tokensOutput);

    return jsonResponse({
      reading: {
        id: savedReading.id,
        handType,
        overallReading: readingData.overall_reading,
        heartLine: readingData.heart_line,
        headLine: readingData.head_line,
        lifeLine: readingData.life_line,
        fateLine: readingData.fate_line,
        marriageLine: readingData.marriage_line,
        loveInsights: readingData.love_insights,
        compatibilityNote: readingData.compatibility_note,
        handShapeAnalysis: readingData.hand_shape_analysis,
        specialMarkings: readingData.special_markings,
        createdAt: savedReading.created_at,
      },
      usage: {
        remaining: usageCheck.remaining - 1,
        limit: usageCheck.limit,
      },
    });
  } catch (err) {
    console.error('Palm reading error:', err);
    return errorResponse(
      err instanceof Error ? err.message : 'Internal server error',
      500,
    );
  }
});
