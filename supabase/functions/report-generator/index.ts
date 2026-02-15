// ============================================================================
// Report Generator Edge Function
// Generates AI-powered periodic relationship reports (weekly/monthly).
//
// POST /report-generator
// Body: { coupleId, reportType, periodStart, periodEnd, language? }
// Returns: { report }
// ============================================================================

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { authenticateRequest, AuthContext } from '../_shared/auth.ts';
import { callAI, logAIUsage } from '../_shared/ai-client.ts';
import { buildCoupleContext } from '../_shared/context-builder.ts';

const FEATURE = 'pet_comment'; // Uses haiku via pet_comment slot

const VALID_REPORT_TYPES = ['weekly', 'monthly'];

interface ReportGeneratorRequest {
  coupleId: string;
  reportType: string;
  periodStart: string;
  periodEnd: string;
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
    const body: ReportGeneratorRequest = await req.json();
    const { coupleId, reportType, periodStart, periodEnd, language = 'en' } = body;

    if (!coupleId || !reportType || !periodStart || !periodEnd) {
      return errorResponse(
        'Missing required fields: coupleId, reportType, periodStart, periodEnd',
      );
    }

    if (!VALID_REPORT_TYPES.includes(reportType)) {
      return errorResponse(
        `Invalid report type. Must be one of: ${VALID_REPORT_TYPES.join(', ')}`,
      );
    }

    // Validate date range
    const startDate = new Date(periodStart);
    const endDate = new Date(periodEnd);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return errorResponse('Invalid date format. Use YYYY-MM-DD.');
    }
    if (endDate < startDate) {
      return errorResponse('periodEnd must be after periodStart.');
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

    // Check if report already exists for this period
    const { data: existingReport } = await supabaseClient
      .from('relationship_reports')
      .select('*')
      .eq('couple_id', coupleId)
      .eq('report_type', reportType)
      .eq('report_period_start', periodStart)
      .maybeSingle();

    if (existingReport) {
      // Mark as viewed by this user
      const isUserA = await isFirstPartner(userId, coupleId, supabaseClient);
      const viewedColumn = isUserA ? 'viewed_by_a' : 'viewed_by_b';

      await supabaseClient
        .from('relationship_reports')
        .update({ [viewedColumn]: true })
        .eq('id', existingReport.id);

      return jsonResponse({
        report: formatReportResponse(existingReport),
        isExisting: true,
      });
    }

    // --- Aggregate metrics for the period ---

    // Chat count
    const { count: chatCount } = await supabaseClient
      .from('chat_messages')
      .select('id', { count: 'exact', head: true })
      .eq('couple_id', coupleId)
      .gte('created_at', periodStart)
      .lte('created_at', `${periodEnd}T23:59:59`);

    // Diary count and mood distribution
    const { data: diaries } = await supabaseClient
      .from('diaries')
      .select('mood, ai_sentiment, diary_date, title')
      .eq('couple_id', coupleId)
      .gte('diary_date', periodStart)
      .lte('diary_date', periodEnd);

    const diaryCount = diaries?.length ?? 0;

    // Calculate mood distribution
    const moodDistribution: Record<string, number> = {};
    let sentimentSum = 0;
    let sentimentCount = 0;
    for (const diary of diaries ?? []) {
      if (diary.mood) {
        moodDistribution[diary.mood] = (moodDistribution[diary.mood] ?? 0) + 1;
      }
      if (diary.ai_sentiment !== null && diary.ai_sentiment !== undefined) {
        sentimentSum += diary.ai_sentiment;
        sentimentCount++;
      }
    }
    const avgSentiment = sentimentCount > 0
      ? Math.round((sentimentSum / sentimentCount) * 100) / 100
      : null;

    // Photo count
    const { count: photoCount } = await supabaseClient
      .from('photos')
      .select('id', { count: 'exact', head: true })
      .eq('couple_id', coupleId)
      .gte('created_at', periodStart)
      .lte('created_at', `${periodEnd}T23:59:59`);

    // Conflict count
    const { data: conflicts } = await supabaseClient
      .from('conflicts')
      .select('title, category, status')
      .eq('couple_id', coupleId)
      .gte('created_at', periodStart)
      .lte('created_at', `${periodEnd}T23:59:59`);

    const conflictCount = conflicts?.length ?? 0;
    const resolvedConflicts = (conflicts ?? []).filter(
      (c: Record<string, unknown>) => c.status === 'resolved',
    ).length;

    // Mission completion rate
    const { data: missions } = await supabaseClient
      .from('daily_missions')
      .select('completed_by_a, completed_by_b, is_couple_mission')
      .eq('couple_id', coupleId)
      .gte('mission_date', periodStart)
      .lte('mission_date', periodEnd);

    const totalMissions = missions?.length ?? 0;
    const completedMissions = (missions ?? []).filter(
      (m: Record<string, unknown>) => m.completed_by_a || m.completed_by_b,
    ).length;
    const missionCompletionRate = totalMissions > 0
      ? Math.round((completedMissions / totalMissions) * 100)
      : 0;

    // Calendar events / dates
    const { count: dateCount } = await supabaseClient
      .from('calendar_events')
      .select('id', { count: 'exact', head: true })
      .eq('couple_id', coupleId)
      .gte('event_date', periodStart)
      .lte('event_date', periodEnd);

    // Pet chat count
    const { count: petChatCount } = await supabaseClient
      .from('pet_conversations')
      .select('id', { count: 'exact', head: true })
      .eq('couple_id', coupleId)
      .gte('created_at', periodStart)
      .lte('created_at', `${periodEnd}T23:59:59`);

    // Build the aggregated metrics
    const activityStats = {
      chatMessages: chatCount ?? 0,
      diaryEntries: diaryCount,
      photos: photoCount ?? 0,
      conflicts: conflictCount,
      resolvedConflicts,
      dates: dateCount ?? 0,
      petChats: petChatCount ?? 0,
      missionsTotal: totalMissions,
      missionsCompleted: completedMissions,
      missionCompletionRate,
      avgSentiment,
    };

    // Build couple context
    const context = await buildCoupleContext(coupleId, supabaseClient);

    // Build diary summary for the AI
    const diarySummary = (diaries ?? [])
      .map((d: Record<string, unknown>) => `- [${d.diary_date}] "${d.title}" (mood: ${d.mood ?? 'unknown'})`)
      .join('\n');

    // Build conflict summary
    const conflictSummary = (conflicts ?? [])
      .map((c: Record<string, unknown>) => `- "${c.title}" (${c.category}, ${c.status})`)
      .join('\n');

    // Build language instruction
    const languageInstruction = {
      ko: '반드시 한국어로 작성해. 따뜻하고 격려하는 어조를 사용해.',
      ja: '必ず日本語で作成してください。温かく励ましの口調を使ってください。',
      en: 'Write in a warm, encouraging, and insightful tone.',
    }[language] ?? 'Write in a warm, encouraging, and insightful tone.';

    const systemPrompt = `You are a relationship analyst generating a ${reportType} report for a couple.

## The Couple
${context.coupleProfile}

## Their Pet
${context.petPersonality}

## Report Period
${periodStart} to ${periodEnd}

## Activity Metrics
- Chat messages sent: ${activityStats.chatMessages}
- Diary entries written: ${activityStats.diaryEntries}
- Photos shared: ${activityStats.photos}
- Conflicts: ${activityStats.conflicts} (${activityStats.resolvedConflicts} resolved)
- Dates/events: ${activityStats.dates}
- Pet conversations: ${activityStats.petChats}
- Missions: ${activityStats.missionsCompleted}/${activityStats.missionsTotal} completed (${activityStats.missionCompletionRate}%)
- Average diary sentiment: ${activityStats.avgSentiment ?? 'N/A'} (-1.0 to 1.0 scale)

## Mood Distribution
${Object.entries(moodDistribution).map(([mood, count]) => `${mood}: ${count}`).join(', ') || 'No mood data'}

## Diary Entries
${diarySummary || 'No diary entries this period.'}

## Conflicts
${conflictSummary || 'No conflicts this period.'}

## Instructions
Generate a comprehensive ${reportType} relationship report.
- Highlight positive moments and accomplishments.
- Gently identify areas for growth without being judgmental.
- Provide actionable suggestions for the next ${reportType === 'weekly' ? 'week' : 'month'}.
- Include a pet commentary that feels personal and caring.
- Score each dimension 0-100 based on the actual metrics.
- ${languageInstruction}

Respond with ONLY valid JSON in this exact structure:
{
  "summary": "2-3 paragraph executive summary of the couple's ${reportType === 'weekly' ? 'week' : 'month'}...",
  "overall_score": 75,
  "communication_score": 80,
  "emotional_score": 70,
  "activity_score": 85,
  "growth_score": 65,
  "highlights": [
    "Highlight 1: Something great that happened...",
    "Highlight 2: An achievement or positive trend...",
    "Highlight 3: A sweet moment worth remembering..."
  ],
  "areas_of_growth": [
    "Growth area 1: Something to work on...",
    "Growth area 2: Another area for improvement..."
  ],
  "recommendations": [
    "Recommendation 1: A specific, actionable suggestion...",
    "Recommendation 2: Another suggestion...",
    "Recommendation 3: A fun activity to try together..."
  ],
  "pet_commentary": "A heartfelt 2-3 sentence commentary from the pet about their humans' progress..."
}`;

    const aiResponse = await callAI({
      systemPrompt,
      messages: [
        {
          role: 'user',
          content: `Please generate our ${reportType} relationship report for ${periodStart} to ${periodEnd}.`,
        },
      ],
      coupleId,
      feature: FEATURE,
      model: 'sonnet', // Override to sonnet for report quality
      maxTokens: 2048,
    });

    // Parse the JSON response
    let reportData: Record<string, unknown>;
    try {
      const cleaned = aiResponse.content
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      reportData = JSON.parse(cleaned);
    } catch {
      console.error('Failed to parse report JSON:', aiResponse.content);
      reportData = {
        summary: aiResponse.content.substring(0, 3000),
        overall_score: null,
        communication_score: null,
        emotional_score: null,
        activity_score: null,
        growth_score: null,
        highlights: [],
        areas_of_growth: [],
        recommendations: [],
        pet_commentary: null,
      };
    }

    // Clamp all scores to 0-100
    for (const scoreKey of ['overall_score', 'communication_score', 'emotional_score', 'activity_score', 'growth_score']) {
      if (typeof reportData[scoreKey] === 'number') {
        reportData[scoreKey] = Math.max(0, Math.min(100, reportData[scoreKey] as number));
      }
    }

    // Ensure arrays
    if (!Array.isArray(reportData.highlights)) reportData.highlights = [];
    if (!Array.isArray(reportData.areas_of_growth)) reportData.areas_of_growth = [];
    if (!Array.isArray(reportData.recommendations)) reportData.recommendations = [];

    // Save to database
    const isUserA = await isFirstPartner(userId, coupleId, supabaseClient);

    const { data: savedReport, error: insertError } = await supabaseClient
      .from('relationship_reports')
      .insert({
        couple_id: coupleId,
        report_type: reportType,
        report_period_start: periodStart,
        report_period_end: periodEnd,
        overall_score: reportData.overall_score ?? null,
        communication_score: reportData.communication_score ?? null,
        emotional_score: reportData.emotional_score ?? null,
        activity_score: reportData.activity_score ?? null,
        growth_score: reportData.growth_score ?? null,
        summary: reportData.summary ?? '',
        highlights: reportData.highlights,
        areas_of_growth: reportData.areas_of_growth,
        recommendations: reportData.recommendations,
        mood_distribution: moodDistribution,
        activity_stats: activityStats,
        chat_count: activityStats.chatMessages,
        diary_count: activityStats.diaryEntries,
        photo_count: activityStats.photos,
        date_count: activityStats.dates,
        conflict_count: activityStats.conflicts,
        mission_completion_rate: activityStats.missionCompletionRate / 100,
        pet_commentary: reportData.pet_commentary ?? null,
        model_used: aiResponse.model,
        language,
        viewed_by_a: isUserA,
        viewed_by_b: !isUserA,
      })
      .select('*')
      .single();

    if (insertError) {
      console.error('Error saving report:', insertError);
      // Handle concurrent creation
      if (insertError.code === '23505') {
        const { data: concurrent } = await supabaseClient
          .from('relationship_reports')
          .select('*')
          .eq('couple_id', coupleId)
          .eq('report_type', reportType)
          .eq('report_period_start', periodStart)
          .single();

        if (concurrent) {
          return jsonResponse({
            report: formatReportResponse(concurrent),
            isExisting: true,
          });
        }
      }
      return errorResponse('Failed to save report', 500);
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
      report: formatReportResponse(savedReport),
      isExisting: false,
    });
  } catch (err) {
    console.error('Report generator error:', err);
    return errorResponse(
      err instanceof Error ? err.message : 'Internal server error',
      500,
    );
  }
});

// --- Helper Functions ---

async function isFirstPartner(
  userId: string,
  coupleId: string,
  supabaseClient: any,
): Promise<boolean> {
  const { data } = await supabaseClient
    .from('couples')
    .select('user1_id')
    .eq('id', coupleId)
    .single();

  return data?.user1_id === userId;
}

function formatReportResponse(
  report: Record<string, unknown>,
): Record<string, unknown> {
  return {
    id: report.id,
    reportType: report.report_type,
    periodStart: report.report_period_start,
    periodEnd: report.report_period_end,
    scores: {
      overall: report.overall_score,
      communication: report.communication_score,
      emotional: report.emotional_score,
      activity: report.activity_score,
      growth: report.growth_score,
    },
    summary: report.summary,
    highlights: report.highlights,
    areasOfGrowth: report.areas_of_growth,
    recommendations: report.recommendations,
    moodDistribution: report.mood_distribution,
    activityStats: report.activity_stats,
    petCommentary: report.pet_commentary,
    createdAt: report.created_at,
  };
}
