// ============================================================================
// Mission Generator Edge Function
// Generates contextual daily missions for couples using AI.
//
// POST /mission-generator
// Body: { coupleId, language? }
// Returns: { missions }
// ============================================================================

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { authenticateRequest, AuthContext } from '../_shared/auth.ts';
import { callAI, logAIUsage } from '../_shared/ai-client.ts';
import { buildCoupleContext } from '../_shared/context-builder.ts';
import { checkUsageLimit } from '../_shared/usage-guard.ts';

const FEATURE = 'mission';

const VALID_MISSION_TYPES = [
  'chat', 'diary', 'photo', 'question', 'pet_care',
  'date_plan', 'compliment', 'surprise', 'exercise',
] as const;

const VALID_REWARD_TYPES = ['coin', 'gem', 'exp'] as const;

interface MissionGeneratorRequest {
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
    const body: MissionGeneratorRequest = await req.json();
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

    // Check if missions already exist for today
    const today = new Date().toISOString().split('T')[0];
    const { data: existingMissions } = await supabaseClient
      .from('daily_missions')
      .select('*')
      .eq('couple_id', coupleId)
      .eq('mission_date', today);

    if (existingMissions && existingMissions.length > 0) {
      return jsonResponse({
        missions: existingMissions.map(formatMissionResponse),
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
        'Daily mission generation limit reached.',
        429,
        { remaining: usageCheck.remaining, limit: usageCheck.limit },
      );
    }

    // Build couple context
    const context = await buildCoupleContext(coupleId, supabaseClient);

    // Fetch recent activity for contextual missions
    const [
      recentDiariesResult,
      recentConflictsResult,
      completedMissionsResult,
      petResult,
    ] = await Promise.all([
      supabaseClient
        .from('diaries')
        .select('title, mood, diary_date')
        .eq('couple_id', coupleId)
        .order('diary_date', { ascending: false })
        .limit(3),
      supabaseClient
        .from('conflicts')
        .select('title, category, status')
        .eq('couple_id', coupleId)
        .order('created_at', { ascending: false })
        .limit(3),
      supabaseClient
        .from('daily_missions')
        .select('title, mission_type, completed_by_a, completed_by_b')
        .eq('couple_id', coupleId)
        .gte('mission_date', new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0])
        .order('mission_date', { ascending: false })
        .limit(10),
      supabaseClient
        .from('pets')
        .select('name, level, mood')
        .eq('couple_id', coupleId)
        .maybeSingle(),
    ]);

    // Calculate mission completion rate for the past week
    const completedMissions = completedMissionsResult.data ?? [];
    const totalMissions = completedMissions.length;
    const fullyCompleted = completedMissions.filter(
      (m: Record<string, unknown>) => m.completed_by_a && m.completed_by_b,
    ).length;
    const completionRate = totalMissions > 0
      ? Math.round((fullyCompleted / totalMissions) * 100)
      : 0;

    // Recent mission types to avoid repeating
    const recentTypes = completedMissions
      .slice(0, 5)
      .map((m: Record<string, unknown>) => m.mission_type)
      .filter(Boolean);

    // Build recent activity context
    const recentDiaries = (recentDiariesResult.data ?? [])
      .map((d: Record<string, unknown>) => `- [${d.diary_date}] "${d.title}" (mood: ${d.mood ?? 'unknown'})`)
      .join('\n');

    const recentConflicts = (recentConflictsResult.data ?? [])
      .map((c: Record<string, unknown>) => `- "${c.title}" (${c.category}, ${c.status})`)
      .join('\n');

    const pet = petResult.data;

    // Build language instruction
    const languageInstruction = {
      ko: '반드시 한국어로 미션을 작성해. 재미있고 귀여운 어조를 사용해.',
      ja: '必ずミッションを日本語で作成してください。楽しくてかわいい口調を使ってください。',
      en: 'Write missions in fun, engaging English.',
    }[language] ?? 'Write missions in fun, engaging English.';

    // Determine day of week for contextual missions
    const dayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    const systemPrompt = `You are a playful mission designer for a couple's relationship app.
You create daily missions that strengthen relationships and keep couples engaged.

## The Couple
${context.coupleProfile}

## Their Pet
${pet ? `${pet.name} (Level ${pet.level}, mood: ${pet.mood})` : 'No pet data'}

## Recent Activity
${recentDiaries || 'No recent diary entries.'}

## Recent Conflicts
${recentConflicts || 'No recent conflicts.'}

## Mission Completion Rate (Past Week)
${completionRate}% (${fullyCompleted}/${totalMissions} missions fully completed by both)

## Today
${today} (${dayOfWeek})

## Instructions
Generate exactly ${profile.is_premium ? 5 : 3} daily missions for this couple.
Each mission should be:
- Contextual: reference the couple's recent activity, mood, or relationship stage when relevant.
- Varied: use different mission_type values. Avoid these recent types: [${recentTypes.join(', ')}].
- Achievable: something they can realistically do today.
- Fun: missions should feel like a game, not a chore.
- Some individual (one partner does it) and some couple missions (both must do it).

${languageInstruction}

Available mission_type values: ${VALID_MISSION_TYPES.join(', ')}

Respond with ONLY valid JSON in this exact structure:
{
  "missions": [
    {
      "title": "Short mission title (max 50 chars)",
      "description": "Fun description of what to do (1-2 sentences)",
      "mission_type": "one of the valid types",
      "reward_type": "coin or gem or exp",
      "reward_amount": 10,
      "is_couple_mission": false
    }
  ]
}

Reward guidelines:
- Easy missions: 5-10 coins or 5-10 exp
- Medium missions: 15-25 coins or 15-20 exp
- Hard/couple missions: 30-50 coins, 1-2 gems, or 25-40 exp`;

    const aiResponse = await callAI({
      systemPrompt,
      messages: [
        {
          role: 'user',
          content: `Generate today's missions for us! It's ${dayOfWeek}.`,
        },
      ],
      coupleId,
      feature: FEATURE,
      maxTokens: 1024,
    });

    // Parse the JSON response
    let missionsData: { missions: Array<Record<string, unknown>> };
    try {
      const cleaned = aiResponse.content
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      missionsData = JSON.parse(cleaned);
    } catch {
      console.error('Failed to parse missions JSON:', aiResponse.content);
      // Fallback: generate a simple default mission set
      missionsData = {
        missions: [
          {
            title: 'Send a sweet message',
            description: 'Send your partner a thoughtful message to brighten their day.',
            mission_type: 'chat',
            reward_type: 'coin',
            reward_amount: 10,
            is_couple_mission: false,
          },
          {
            title: 'Write in your diary',
            description: 'Write about something you appreciate about your partner today.',
            mission_type: 'diary',
            reward_type: 'exp',
            reward_amount: 15,
            is_couple_mission: false,
          },
          {
            title: 'Answer today\'s question',
            description: 'Check out and answer today\'s daily question together.',
            mission_type: 'question',
            reward_type: 'coin',
            reward_amount: 20,
            is_couple_mission: true,
          },
        ],
      };
    }

    // Validate and normalize missions
    const validMissions = (missionsData.missions ?? [])
      .slice(0, 5) // Max 5 missions
      .map((m: Record<string, unknown>) => {
        // Validate mission_type
        const missionType = VALID_MISSION_TYPES.includes(
          m.mission_type as typeof VALID_MISSION_TYPES[number],
        )
          ? m.mission_type
          : 'chat';

        // Validate reward_type
        const rewardType = VALID_REWARD_TYPES.includes(
          m.reward_type as typeof VALID_REWARD_TYPES[number],
        )
          ? m.reward_type
          : 'coin';

        // Clamp reward_amount
        const rewardAmount = Math.max(
          5,
          Math.min(50, typeof m.reward_amount === 'number' ? m.reward_amount : 10),
        );

        return {
          couple_id: coupleId,
          mission_date: today,
          title: typeof m.title === 'string' ? m.title.substring(0, 100) : 'Daily Mission',
          description: typeof m.description === 'string' ? m.description.substring(0, 500) : null,
          mission_type: missionType,
          reward_type: rewardType,
          reward_amount: rewardAmount,
          is_couple_mission: m.is_couple_mission === true,
          is_ai_generated: true,
        };
      });

    if (validMissions.length === 0) {
      return errorResponse('Failed to generate valid missions', 500);
    }

    // Insert missions into database
    const { data: savedMissions, error: insertError } = await supabaseClient
      .from('daily_missions')
      .insert(validMissions)
      .select('*');

    if (insertError) {
      console.error('Error saving missions:', insertError);
      // Handle concurrent creation
      if (insertError.code === '23505') {
        const { data: concurrent } = await supabaseClient
          .from('daily_missions')
          .select('*')
          .eq('couple_id', coupleId)
          .eq('mission_date', today);

        if (concurrent && concurrent.length > 0) {
          return jsonResponse({
            missions: concurrent.map(formatMissionResponse),
            isExisting: true,
          });
        }
      }
      return errorResponse('Failed to save missions', 500);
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
      missions: (savedMissions ?? []).map(formatMissionResponse),
      isExisting: false,
    });
  } catch (err) {
    console.error('Mission generator error:', err);
    return errorResponse(
      err instanceof Error ? err.message : 'Internal server error',
      500,
    );
  }
});

// --- Helper Functions ---

function formatMissionResponse(
  mission: Record<string, unknown>,
): Record<string, unknown> {
  return {
    id: mission.id,
    date: mission.mission_date,
    title: mission.title,
    description: mission.description,
    missionType: mission.mission_type,
    rewardType: mission.reward_type,
    rewardAmount: mission.reward_amount,
    completedByA: mission.completed_by_a,
    completedByB: mission.completed_by_b,
    completedAt: mission.completed_at,
    isCoupleMission: mission.is_couple_mission,
  };
}
