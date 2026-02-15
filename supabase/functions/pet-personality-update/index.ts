// ============================================================================
// Pet Personality Update Edge Function (Cron Job)
// Weekly evolution of pet personality based on couple's interactions.
// Designed to be called by pg_cron or a scheduled invocation.
//
// POST /pet-personality-update
// Headers: Authorization with service role key
// Body: {} (processes all active couples)
// Returns: { updatedCount, results }
// ============================================================================

import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.95.3';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { callAI } from '../_shared/ai-client.ts';

const MAX_ADJUSTMENT = 0.1; // Maximum personality shift per axis per week

interface PersonalityUpdate {
  petId: string;
  coupleId: string;
  status: string;
  adjustments?: Record<string, number>;
  error?: string;
}

serve(async (req: Request) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    // Verify this is a service role or cron invocation
    const authHeader = req.headers.get('Authorization');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');

    if (!supabaseUrl || !serviceRoleKey) {
      return errorResponse('Server configuration error', 500);
    }

    // For cron jobs, validate the service role key
    const providedToken = authHeader?.replace('Bearer ', '');
    if (providedToken !== serviceRoleKey) {
      // Also allow a custom cron secret
      const cronSecret = Deno.env.get('CRON_SECRET');
      const providedCronSecret = req.headers.get('x-cron-secret');

      if (!cronSecret || providedCronSecret !== cronSecret) {
        return errorResponse('Unauthorized: only service role or cron can invoke this', 401);
      }
    }

    // Create admin client to bypass RLS
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Fetch all active couples with pets
    const { data: activePets, error: fetchError } = await adminClient
      .from('pets')
      .select(`
        id, couple_id,
        pet_personalities(*)
      `)
      .not('couple_id', 'is', null);

    if (fetchError) {
      console.error('Error fetching active pets:', fetchError);
      return errorResponse('Failed to fetch pets', 500);
    }

    if (!activePets || activePets.length === 0) {
      return jsonResponse({ updatedCount: 0, results: [], message: 'No active pets found' });
    }

    const oneWeekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
    const results: PersonalityUpdate[] = [];

    // Process each pet/couple
    for (const pet of activePets) {
      const coupleId = pet.couple_id;
      const personality = Array.isArray(pet.pet_personalities)
        ? pet.pet_personalities[0]
        : pet.pet_personalities;

      if (!personality) {
        results.push({
          petId: pet.id,
          coupleId,
          status: 'skipped',
          error: 'No personality record found',
        });
        continue;
      }

      try {
        // Collect past week's interactions in parallel
        const [
          chatResult,
          diaryResult,
          conflictResult,
          missionResult,
          questionResult,
        ] = await Promise.all([
          // Pet conversations
          adminClient
            .from('pet_conversations')
            .select('role, content')
            .eq('couple_id', coupleId)
            .gte('created_at', oneWeekAgo)
            .order('created_at', { ascending: false })
            .limit(30),

          // Diary entries
          adminClient
            .from('diaries')
            .select('mood, ai_sentiment, ai_tags, title')
            .eq('couple_id', coupleId)
            .gte('created_at', oneWeekAgo)
            .limit(10),

          // Conflicts
          adminClient
            .from('conflicts')
            .select('title, category, status, ai_verdict')
            .eq('couple_id', coupleId)
            .gte('created_at', oneWeekAgo)
            .limit(5),

          // Mission completions
          adminClient
            .from('daily_missions')
            .select('mission_type, completed_by_a, completed_by_b')
            .eq('couple_id', coupleId)
            .gte('mission_date', oneWeekAgo.split('T')[0])
            .limit(20),

          // Daily questions
          adminClient
            .from('daily_questions')
            .select('answer_a_text, answer_b_text')
            .eq('couple_id', coupleId)
            .gte('question_date', oneWeekAgo.split('T')[0])
            .limit(7),
        ]);

        const chats = chatResult.data ?? [];
        const diaries = diaryResult.data ?? [];
        const conflicts = conflictResult.data ?? [];
        const missions = missionResult.data ?? [];
        const questions = questionResult.data ?? [];

        // Skip if no meaningful activity
        const totalActivity = chats.length + diaries.length + conflicts.length + missions.length;
        if (totalActivity < 3) {
          results.push({
            petId: pet.id,
            coupleId,
            status: 'skipped',
            error: 'Insufficient activity for personality update',
          });
          continue;
        }

        // Build summary of the week's interactions
        const chatSummary = chats.length > 0
          ? `${chats.length} pet conversations. Sample messages: ${chats.slice(0, 5).map((c: Record<string, unknown>) => `"${(c.content as string).substring(0, 80)}"`).join('; ')}`
          : 'No pet conversations.';

        const diarySummary = diaries.length > 0
          ? `${diaries.length} diary entries. Moods: ${diaries.map((d: Record<string, unknown>) => d.mood).filter(Boolean).join(', ')}. Avg sentiment: ${diaries.reduce((sum: number, d: Record<string, unknown>) => sum + ((d.ai_sentiment as number) ?? 0), 0) / diaries.length}`
          : 'No diary entries.';

        const conflictSummary = conflicts.length > 0
          ? `${conflicts.length} conflicts. Categories: ${conflicts.map((c: Record<string, unknown>) => c.category).join(', ')}. Resolved: ${conflicts.filter((c: Record<string, unknown>) => c.status === 'resolved').length}`
          : 'No conflicts.';

        const missionCompletion = missions.length > 0
          ? `${missions.filter((m: Record<string, unknown>) => m.completed_by_a || m.completed_by_b).length}/${missions.length} missions completed.`
          : 'No missions.';

        const questionEngagement = questions.length > 0
          ? `${questions.filter((q: Record<string, unknown>) => q.answer_a_text && q.answer_b_text).length}/${questions.length} questions answered by both.`
          : 'No daily questions.';

        const currentPersonality = `warmth: ${personality.warmth}, humor: ${personality.humor}, energy: ${personality.energy_level}, empathy: ${personality.empathy}, sass: ${personality.sass}, curiosity: ${personality.curiosity}, mystical: ${personality.mystical}, emoji_frequency: ${personality.emoji_frequency}, formality: ${personality.formality}`;

        const systemPrompt = `You are a pet personality evolution engine. Based on a week of couple interactions, you suggest small personality parameter adjustments for the couple's AI pet.

## Current Pet Personality Parameters (all 0.0-1.0)
${currentPersonality}

## Current Dynamics Summary
${personality.couple_dynamics_summary ?? 'No summary yet.'}

## Current Emotional Patterns
${personality.emotional_patterns ?? 'No patterns detected yet.'}

## Current Common Topics
${JSON.stringify(personality.common_topics ?? [])}

## This Week's Activity Summary
Chat activity: ${chatSummary}
Diary activity: ${diarySummary}
Conflict activity: ${conflictSummary}
Mission activity: ${missionCompletion}
Question engagement: ${questionEngagement}

## Rules
- Each parameter can shift by at most ${MAX_ADJUSTMENT} per week (positive or negative).
- Parameters must stay within 0.0 to 1.0.
- If the couple is going through conflict, empathy should increase slightly.
- If the couple is very active and engaged, energy should increase.
- If the couple's conversations are funny/light, humor can increase.
- Sass should increase if the couple seems comfortable with playful banter.
- Mystical increases if the couple uses fortune/tarot/destiny features.
- Update the dynamics summary and emotional patterns based on this week's data.
- Extract common topics from conversations and diaries.
- Only suggest meaningful changes. If no change is warranted for an axis, keep it at 0.

Respond with ONLY valid JSON:
{
  "adjustments": {
    "warmth": 0.05,
    "humor": -0.02,
    "energy_level": 0.03,
    "empathy": 0.0,
    "sass": 0.01,
    "curiosity": 0.0,
    "mystical": 0.0,
    "emoji_frequency": 0.0,
    "formality": 0.0
  },
  "couple_dynamics_summary": "Updated summary of couple dynamics...",
  "emotional_patterns": "Updated emotional patterns observed...",
  "common_topics": ["topic1", "topic2", "topic3"],
  "conflict_patterns": "Any recurring conflict patterns noticed, or null",
  "reasoning": "Brief explanation of why these adjustments were made"
}`;

        const aiResponse = await callAI({
          systemPrompt,
          messages: [
            {
              role: 'user',
              content: 'Based on this week\'s interactions, suggest personality adjustments.',
            },
          ],
          coupleId,
          feature: 'pet_comment', // Uses haiku for efficiency
          maxTokens: 512,
        });

        // Parse the response
        let updateData: Record<string, unknown>;
        try {
          const cleaned = aiResponse.content
            .replace(/```json\n?/g, '')
            .replace(/```\n?/g, '')
            .trim();
          updateData = JSON.parse(cleaned);
        } catch {
          console.error(`Failed to parse personality update for pet ${pet.id}:`, aiResponse.content);
          results.push({
            petId: pet.id,
            coupleId,
            status: 'error',
            error: 'Failed to parse AI response',
          });
          continue;
        }

        const adjustments = updateData.adjustments as Record<string, number> | undefined;
        if (!adjustments || typeof adjustments !== 'object') {
          results.push({
            petId: pet.id,
            coupleId,
            status: 'error',
            error: 'Invalid adjustments format',
          });
          continue;
        }

        // Apply adjustments with clamping
        const personalityFields = [
          'warmth', 'humor', 'energy_level', 'empathy', 'sass',
          'curiosity', 'mystical', 'emoji_frequency', 'formality',
        ];

        const updatePayload: Record<string, unknown> = {};
        const appliedAdjustments: Record<string, number> = {};

        for (const field of personalityFields) {
          const adjustment = adjustments[field];
          if (typeof adjustment === 'number' && adjustment !== 0) {
            // Clamp adjustment to max range
            const clampedAdjustment = Math.max(
              -MAX_ADJUSTMENT,
              Math.min(MAX_ADJUSTMENT, adjustment),
            );
            const currentValue = personality[field] ?? 0.5;
            const newValue = Math.max(0, Math.min(1, currentValue + clampedAdjustment));

            // Only update if there's an actual change
            if (Math.abs(newValue - currentValue) > 0.001) {
              updatePayload[field] = Math.round(newValue * 1000) / 1000;
              appliedAdjustments[field] = clampedAdjustment;
            }
          }
        }

        // Update text fields
        if (typeof updateData.couple_dynamics_summary === 'string') {
          updatePayload.couple_dynamics_summary = updateData.couple_dynamics_summary;
        }
        if (typeof updateData.emotional_patterns === 'string') {
          updatePayload.emotional_patterns = updateData.emotional_patterns;
        }
        if (typeof updateData.conflict_patterns === 'string') {
          updatePayload.conflict_patterns = updateData.conflict_patterns;
        }
        if (Array.isArray(updateData.common_topics)) {
          updatePayload.common_topics = updateData.common_topics;
        }

        updatePayload.interaction_count = (personality.interaction_count ?? 0) + totalActivity;
        updatePayload.last_personality_update = new Date().toISOString();

        // Apply the update
        const { error: updateError } = await adminClient
          .from('pet_personalities')
          .update(updatePayload)
          .eq('pet_id', pet.id);

        if (updateError) {
          console.error(`Error updating personality for pet ${pet.id}:`, updateError);
          results.push({
            petId: pet.id,
            coupleId,
            status: 'error',
            error: `Database update failed: ${updateError.message}`,
          });
          continue;
        }

        results.push({
          petId: pet.id,
          coupleId,
          status: 'updated',
          adjustments: appliedAdjustments,
        });
      } catch (petError) {
        console.error(`Error processing pet ${pet.id}:`, petError);
        results.push({
          petId: pet.id,
          coupleId,
          status: 'error',
          error: petError instanceof Error ? petError.message : 'Unknown error',
        });
      }
    }

    const updatedCount = results.filter((r) => r.status === 'updated').length;

    return jsonResponse({
      updatedCount,
      totalProcessed: activePets.length,
      results,
    });
  } catch (err) {
    console.error('Pet personality update error:', err);
    return errorResponse(
      err instanceof Error ? err.message : 'Internal server error',
      500,
    );
  }
});
