// ============================================================================
// Face Reading Edge Function
// Analyzes a user's face photo using Claude Vision for Eastern physiognomy.
//
// POST /face-reading
// Body: { coupleId, imageBase64, language? }
// Returns: { reading }
// ============================================================================

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { authenticateRequest, AuthContext } from '../_shared/auth.ts';
import { logAIUsage } from '../_shared/ai-client.ts';
import { checkUsageLimit } from '../_shared/usage-guard.ts';

const FEATURE = 'face_reading';
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

interface FaceReadingRequest {
  coupleId: string;
  imageBase64: string;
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
    const body: FaceReadingRequest = await req.json();
    const {
      coupleId,
      imageBase64,
      mediaType = 'image/jpeg',
      language = 'en',
    } = body;

    if (!coupleId || !imageBase64) {
      return errorResponse(
        'Missing required fields: coupleId, imageBase64',
      );
    }

    // Validate image size (base64 is ~4/3 of original)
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
        'Daily face reading limit reached. Upgrade to Premium for unlimited readings.',
        429,
        { remaining: usageCheck.remaining, limit: usageCheck.limit },
      );
    }

    // Build language instruction
    const languageInstruction = {
      ko: '반드시 한국어로 작성해. 관상학에 어울리는 신비롭고 통찰력 있는 어조를 사용해.',
      ja: '必ず日本語で作成してください。人相学にふさわしい神秘的で洞察力のある口調を使ってください。',
      en: 'Write in an insightful, mystical tone befitting physiognomy.',
    }[language] ?? 'Write in an insightful, mystical tone befitting physiognomy.';

    const systemPrompt = `You are a master of Eastern physiognomy (face reading / 관상 / 人相学).
You analyze facial features to reveal personality traits, relationship tendencies, and fortune indicators.

## Important Guidelines
- Analyze the face in the image with respect and positivity.
- Focus on personality traits, emotional tendencies, and relationship style.
- NEVER make negative comments about attractiveness or appearance.
- Frame everything constructively, even challenging traits.
- Include specific observations about facial features (face shape, eyes, eyebrows, nose, mouth, forehead, chin).
- Relate findings to love life and relationship compatibility.
- ${languageInstruction}

Respond with ONLY valid JSON in this exact structure:
{
  "overall_reading": "Comprehensive 3-4 paragraph face reading...",
  "face_shape": "Analysis of face shape and what it reveals...",
  "eye_analysis": "What the eyes reveal about emotional depth...",
  "nose_analysis": "What the nose reveals about ambition and wealth fortune...",
  "mouth_analysis": "What the mouth reveals about communication and relationships...",
  "forehead_analysis": "What the forehead reveals about intellect and early fortune...",
  "personality_traits": ["trait1", "trait2", "trait3", "trait4", "trait5"],
  "relationship_style": "How this person tends to behave in romantic relationships...",
  "fortune_aspects": {
    "love": "Love fortune indicator (1-10 scale with explanation)",
    "career": "Career fortune indicator",
    "wealth": "Wealth fortune indicator",
    "health": "Health fortune indicator"
  },
  "compatibility_note": "What kind of partner complements this face type..."
}`;

    // Call Claude Vision API directly (since callAI doesn't support image content)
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
              text: 'Please analyze this face and provide a detailed physiognomy reading.',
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
      console.error('Failed to parse face reading JSON:', textBlock.text);
      readingData = {
        overall_reading: textBlock.text.substring(0, 3000),
        personality_traits: [],
        fortune_aspects: {},
        compatibility_note: '',
      };
    }

    // Ensure personality_traits is a valid array
    if (!Array.isArray(readingData.personality_traits)) {
      readingData.personality_traits = [];
    }

    // Save TEXT ONLY to face_readings table (NO image storage)
    const { data: savedReading, error: insertError } = await supabaseClient
      .from('face_readings')
      .insert({
        couple_id: coupleId,
        user_id: userId,
        photo_url: 'analyzed_in_memory',  // No image stored for privacy
        overall_reading: readingData.overall_reading ?? '',
        face_shape: readingData.face_shape ?? null,
        eye_analysis: readingData.eye_analysis ?? null,
        nose_analysis: readingData.nose_analysis ?? null,
        mouth_analysis: readingData.mouth_analysis ?? null,
        forehead_analysis: readingData.forehead_analysis ?? null,
        compatibility_note: readingData.compatibility_note ?? null,
        personality_traits: readingData.personality_traits,
        fortune_aspects: readingData.fortune_aspects ?? {},
        model_used: 'claude-sonnet-4-20250514',
        language,
      })
      .select('id, created_at')
      .single();

    if (insertError) {
      console.error('Error saving face reading:', insertError);
      return errorResponse('Failed to save face reading', 500);
    }

    // Log usage
    await logAIUsage(supabaseClient, userId, FEATURE, tokensInput, tokensOutput);

    return jsonResponse({
      reading: {
        id: savedReading.id,
        overallReading: readingData.overall_reading,
        faceShape: readingData.face_shape,
        eyeAnalysis: readingData.eye_analysis,
        noseAnalysis: readingData.nose_analysis,
        mouthAnalysis: readingData.mouth_analysis,
        foreheadAnalysis: readingData.forehead_analysis,
        personalityTraits: readingData.personality_traits,
        fortuneAspects: readingData.fortune_aspects,
        relationshipStyle: readingData.relationship_style,
        compatibilityNote: readingData.compatibility_note,
        createdAt: savedReading.created_at,
      },
      usage: {
        remaining: usageCheck.remaining - 1,
        limit: usageCheck.limit,
      },
    });
  } catch (err) {
    console.error('Face reading error:', err);
    return errorResponse(
      err instanceof Error ? err.message : 'Internal server error',
      500,
    );
  }
});
