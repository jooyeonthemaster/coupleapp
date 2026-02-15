// ============================================================================
// Destiny Reading Edge Function
// Full BaZi (Four Pillars) destiny and compatibility reading for a couple.
//
// POST /destiny-reading
// Body: { coupleId, language? }
// Returns: { reading }
// ============================================================================

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { authenticateRequest, AuthContext } from '../_shared/auth.ts';
import { callAI, logAIUsage } from '../_shared/ai-client.ts';
import { buildCoupleContext } from '../_shared/context-builder.ts';
import { checkUsageLimit } from '../_shared/usage-guard.ts';

const FEATURE = 'destiny_reading';

interface DestinyReadingRequest {
  coupleId: string;
  language?: string;
}

/**
 * Computes the Heavenly Stem and Earthly Branch for a given birth date.
 * Simplified BaZi calculation based on the Chinese sexagenary cycle.
 */
function computeBaZiPillars(birthDate: string, birthTime?: string | null) {
  const date = new Date(birthDate);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  const heavenlyStems = [
    'Jia (Wood+)', 'Yi (Wood-)', 'Bing (Fire+)', 'Ding (Fire-)',
    'Wu (Earth+)', 'Ji (Earth-)', 'Geng (Metal+)', 'Xin (Metal-)',
    'Ren (Water+)', 'Gui (Water-)',
  ];

  const earthlyBranches = [
    'Zi (Rat)', 'Chou (Ox)', 'Yin (Tiger)', 'Mao (Rabbit)',
    'Chen (Dragon)', 'Si (Snake)', 'Wu (Horse)', 'Wei (Goat)',
    'Shen (Monkey)', 'You (Rooster)', 'Xu (Dog)', 'Hai (Pig)',
  ];

  // Year pillar: stem = (year - 4) % 10, branch = (year - 4) % 12
  const yearStem = heavenlyStems[(year - 4) % 10];
  const yearBranch = earthlyBranches[(year - 4) % 12];

  // Month pillar (simplified): based on month index
  const monthStem = heavenlyStems[((year - 4) % 5 * 2 + month) % 10];
  const monthBranch = earthlyBranches[(month + 1) % 12];

  // Day pillar (simplified): using a basic day count
  const dayCount = Math.floor(
    (date.getTime() - new Date('1900-01-01').getTime()) / 86400000,
  );
  const dayStem = heavenlyStems[(dayCount + 10) % 10];
  const dayBranch = earthlyBranches[(dayCount + 12) % 12];

  // Hour pillar (if birth time is known)
  let hourStem = 'Unknown';
  let hourBranch = 'Unknown';
  if (birthTime) {
    const hour = parseInt(birthTime.split(':')[0], 10);
    const hourIndex = Math.floor((hour + 1) / 2) % 12;
    hourBranch = earthlyBranches[hourIndex];
    hourStem = heavenlyStems[(dayCount % 5 * 2 + hourIndex) % 10];
  }

  // Element balance
  const allPillars = `${yearStem} ${monthStem} ${dayStem} ${hourStem}`;
  const elements: Record<string, number> = {
    Wood: 0, Fire: 0, Earth: 0, Metal: 0, Water: 0,
  };
  for (const element of Object.keys(elements)) {
    const regex = new RegExp(element, 'gi');
    elements[element] = (allPillars.match(regex) || []).length;
  }

  return {
    yearPillar: `${yearStem} / ${yearBranch}`,
    monthPillar: `${monthStem} / ${monthBranch}`,
    dayPillar: `${dayStem} / ${dayBranch}`,
    hourPillar: birthTime ? `${hourStem} / ${hourBranch}` : 'Unknown (birth time not provided)',
    elements,
    dayMaster: dayStem,
  };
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
    const body: DestinyReadingRequest = await req.json();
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

    // Check if reading already exists for this year
    const currentYear = new Date().getFullYear();
    const { data: existingReading } = await supabaseClient
      .from('destiny_readings')
      .select('*')
      .eq('couple_id', coupleId)
      .eq('reading_year', currentYear)
      .maybeSingle();

    if (existingReading) {
      return jsonResponse({
        reading: formatReadingResponse(existingReading),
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
        'Monthly destiny reading limit reached. Upgrade to Premium for unlimited readings.',
        429,
        { remaining: usageCheck.remaining, limit: usageCheck.limit },
      );
    }

    // Fetch both users' profiles with birth data
    const { data: couple } = await supabaseClient
      .from('couples')
      .select(`
        id,
        user1:profiles!couples_user1_id_fkey(id, display_name, birth_date, birth_time, birth_timezone, gender, mbti),
        user2:profiles!couples_user2_id_fkey(id, display_name, birth_date, birth_time, birth_timezone, gender, mbti)
      `)
      .eq('id', coupleId)
      .single();

    if (!couple || !couple.user1 || !couple.user2) {
      return errorResponse('Could not fetch couple profile data', 500);
    }

    const userA = couple.user1;
    const userB = couple.user2;

    if (!userA.birth_date || !userB.birth_date) {
      return errorResponse(
        'Both partners must have birth dates set for a destiny reading.',
      );
    }

    // Compute BaZi pillars for both users
    const pillarsA = computeBaZiPillars(userA.birth_date, userA.birth_time);
    const pillarsB = computeBaZiPillars(userB.birth_date, userB.birth_time);

    // Build couple context
    const context = await buildCoupleContext(coupleId, supabaseClient);

    // Build language instruction
    const languageInstruction = {
      ko: '반드시 한국어로 작성해. 사주팔자에 어울리는 깊이 있고 신비로운 어조를 사용해.',
      ja: '必ず日本語で作成してください。四柱推命にふさわしい深みのある神秘的な口調を使ってください。',
      en: 'Write in a wise, mystical yet accessible tone suitable for destiny readings.',
    }[language] ?? 'Write in a wise, mystical yet accessible tone suitable for destiny readings.';

    const systemPrompt = `You are a master of Eastern destiny analysis, specializing in BaZi (Four Pillars of Destiny) and couple compatibility readings.

## Partner A: ${userA.display_name}
Birth Date: ${userA.birth_date}
Birth Time: ${userA.birth_time ?? 'Unknown'}
Gender: ${userA.gender ?? 'Unknown'}
MBTI: ${userA.mbti ?? 'Unknown'}

BaZi Pillars:
  Year: ${pillarsA.yearPillar}
  Month: ${pillarsA.monthPillar}
  Day: ${pillarsA.dayPillar}
  Hour: ${pillarsA.hourPillar}
  Day Master: ${pillarsA.dayMaster}
  Element Balance: Wood=${pillarsA.elements.Wood}, Fire=${pillarsA.elements.Fire}, Earth=${pillarsA.elements.Earth}, Metal=${pillarsA.elements.Metal}, Water=${pillarsA.elements.Water}

## Partner B: ${userB.display_name}
Birth Date: ${userB.birth_date}
Birth Time: ${userB.birth_time ?? 'Unknown'}
Gender: ${userB.gender ?? 'Unknown'}
MBTI: ${userB.mbti ?? 'Unknown'}

BaZi Pillars:
  Year: ${pillarsB.yearPillar}
  Month: ${pillarsB.monthPillar}
  Day: ${pillarsB.dayPillar}
  Hour: ${pillarsB.hourPillar}
  Day Master: ${pillarsB.dayMaster}
  Element Balance: Wood=${pillarsB.elements.Wood}, Fire=${pillarsB.elements.Fire}, Earth=${pillarsB.elements.Earth}, Metal=${pillarsB.elements.Metal}, Water=${pillarsB.elements.Water}

## The Couple
${context.coupleProfile}

## Instructions
Provide a comprehensive destiny compatibility reading for this couple for the year ${currentYear}.

${languageInstruction}

Respond with ONLY valid JSON in this exact structure:
{
  "compatibility_score": 78,
  "overall_reading": "A comprehensive 3-5 paragraph overall destiny reading covering their compatibility...",
  "element_analysis": "Detailed analysis of their element interactions and balance...",
  "strengths": "Their strongest compatibility aspects (2-3 paragraphs)...",
  "challenges": "Potential friction points and how to navigate them (2-3 paragraphs)...",
  "yearly_forecast": "Specific forecast for ${currentYear} including favorable months...",
  "monthly_forecasts": {
    "1": "January forecast...",
    "2": "February forecast...",
    "3": "March forecast...",
    "4": "April forecast...",
    "5": "May forecast...",
    "6": "June forecast...",
    "7": "July forecast...",
    "8": "August forecast...",
    "9": "September forecast...",
    "10": "October forecast...",
    "11": "November forecast...",
    "12": "December forecast..."
  },
  "caution_periods": ["YYYY-MM period description"],
  "advice": "Practical relationship advice based on their destiny...",
  "western_comparison": "Brief comparison with Western astrology if applicable..."
}`;

    const aiResponse = await callAI({
      systemPrompt,
      messages: [
        {
          role: 'user',
          content: `Please generate our full BaZi compatibility and destiny reading for ${currentYear}.`,
        },
      ],
      coupleId,
      feature: FEATURE,
      maxTokens: 4096,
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
      console.error('Failed to parse destiny reading JSON:', aiResponse.content);
      readingData = {
        compatibility_score: null,
        overall_reading: aiResponse.content.substring(0, 5000),
        element_analysis: null,
        strengths: null,
        challenges: null,
        yearly_forecast: null,
        monthly_forecasts: null,
        caution_periods: null,
        advice: null,
        western_comparison: null,
      };
    }

    // Clamp compatibility score
    if (typeof readingData.compatibility_score === 'number') {
      readingData.compatibility_score = Math.max(
        0,
        Math.min(100, readingData.compatibility_score),
      );
    }

    // Save to database
    const { data: savedReading, error: insertError } = await supabaseClient
      .from('destiny_readings')
      .insert({
        couple_id: coupleId,
        reading_year: currentYear,
        user_a_pillars: pillarsA,
        user_b_pillars: pillarsB,
        user_a_elements: pillarsA.elements,
        user_b_elements: pillarsB.elements,
        compatibility_score: readingData.compatibility_score ?? null,
        overall_reading: readingData.overall_reading ?? '',
        element_analysis: readingData.element_analysis ?? null,
        strengths: readingData.strengths ?? null,
        challenges: readingData.challenges ?? null,
        yearly_forecast: readingData.yearly_forecast ?? null,
        monthly_forecasts: readingData.monthly_forecasts ?? null,
        caution_periods: readingData.caution_periods ?? null,
        advice: readingData.advice ?? null,
        western_comparison: readingData.western_comparison ?? null,
        language,
      })
      .select('*')
      .single();

    if (insertError) {
      console.error('Error saving destiny reading:', insertError);
      // Handle concurrent creation
      if (insertError.code === '23505') {
        const { data: concurrent } = await supabaseClient
          .from('destiny_readings')
          .select('*')
          .eq('couple_id', coupleId)
          .eq('reading_year', currentYear)
          .single();

        if (concurrent) {
          return jsonResponse({
            reading: formatReadingResponse(concurrent),
            isExisting: true,
          });
        }
      }
      return errorResponse('Failed to save destiny reading', 500);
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
      reading: formatReadingResponse(savedReading),
      isExisting: false,
    });
  } catch (err) {
    console.error('Destiny reading error:', err);
    return errorResponse(
      err instanceof Error ? err.message : 'Internal server error',
      500,
    );
  }
});

// --- Helper Functions ---

function formatReadingResponse(
  reading: Record<string, unknown>,
): Record<string, unknown> {
  return {
    id: reading.id,
    year: reading.reading_year,
    compatibilityScore: reading.compatibility_score,
    overallReading: reading.overall_reading,
    elementAnalysis: reading.element_analysis,
    strengths: reading.strengths,
    challenges: reading.challenges,
    yearlyForecast: reading.yearly_forecast,
    monthlyForecasts: reading.monthly_forecasts,
    cautionPeriods: reading.caution_periods,
    advice: reading.advice,
    westernComparison: reading.western_comparison,
    userAPillars: reading.user_a_pillars,
    userBPillars: reading.user_b_pillars,
    createdAt: reading.created_at,
  };
}
