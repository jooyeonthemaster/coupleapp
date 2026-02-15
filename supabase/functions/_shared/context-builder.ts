// ============================================================================
// Couple Context Builder
// Assembles relevant couple data into formatted strings for AI prompts.
// Used by pet-chat, daily-question, daily-fortune, and other AI features.
// ============================================================================

export interface CoupleContext {
  coupleProfile: string;
  petPersonality: string;
  recentHistory: string;
  destinyContext: string;
}

/**
 * Fetches and formats couple data, pet personality, recent activity,
 * and destiny information into context strings for AI prompts.
 */
export async function buildCoupleContext(
  coupleId: string,
  supabaseClient: any,
): Promise<CoupleContext> {
  // Fetch all context data in parallel for performance
  const [
    coupleResult,
    petResult,
    personalityResult,
    recentDiariesResult,
    recentQuestionsResult,
    destinyResult,
  ] = await Promise.all([
    // Couple + both profiles
    supabaseClient
      .from('couples')
      .select(`
        id, anniversary_date, couple_name, status,
        user1:profiles!couples_user1_id_fkey(id, name, nickname, gender, mbti, birth_date, language),
        user2:profiles!couples_user2_id_fkey(id, name, nickname, gender, mbti, birth_date, language)
      `)
      .eq('id', coupleId)
      .single(),

    // Pet
    supabaseClient
      .from('pets')
      .select('id, name, species, level, mood, personality_type')
      .eq('couple_id', coupleId)
      .maybeSingle(),

    // Pet personality (fetched separately as it's in a different table)
    supabaseClient
      .from('pet_personalities')
      .select('*')
      .eq(
        'pet_id',
        // We need the pet ID first; we'll handle this with a subquery approach below
        (
          await supabaseClient
            .from('pets')
            .select('id')
            .eq('couple_id', coupleId)
            .maybeSingle()
        ).data?.id ?? '00000000-0000-0000-0000-000000000000',
      )
      .maybeSingle(),

    // Recent diaries (last 5)
    supabaseClient
      .from('diaries')
      .select('title, mood, ai_summary, diary_date, author_id')
      .eq('couple_id', coupleId)
      .order('diary_date', { ascending: false })
      .limit(5),

    // Recent daily questions (last 7)
    supabaseClient
      .from('daily_questions')
      .select('question_text, answer_a_text, answer_b_text, question_date')
      .eq('couple_id', coupleId)
      .order('question_date', { ascending: false })
      .limit(7),

    // Latest destiny reading
    supabaseClient
      .from('destiny_readings')
      .select('compatibility_score, overall_reading, strengths, challenges')
      .eq('couple_id', coupleId)
      .order('reading_year', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  // --- Build couple profile string ---
  const couple = coupleResult.data;
  let coupleProfile = 'No couple data available.';

  if (couple) {
    const user1 = couple.user1;
    const user2 = couple.user2;
    const parts: string[] = [];

    if (couple.couple_name) {
      parts.push(`Couple name: ${couple.couple_name}`);
    }
    if (couple.anniversary_date) {
      parts.push(`Anniversary: ${couple.anniversary_date}`);
    }

    if (user1) {
      parts.push(
        `Partner A: ${user1.nickname ?? user1.name}` +
          (user1.gender ? `, ${user1.gender}` : '') +
          (user1.mbti ? `, MBTI: ${user1.mbti}` : '') +
          (user1.birth_date ? `, born ${user1.birth_date}` : ''),
      );
    }
    if (user2) {
      parts.push(
        `Partner B: ${user2.nickname ?? user2.name}` +
          (user2.gender ? `, ${user2.gender}` : '') +
          (user2.mbti ? `, MBTI: ${user2.mbti}` : '') +
          (user2.birth_date ? `, born ${user2.birth_date}` : ''),
      );
    }

    coupleProfile = parts.join('\n');
  }

  // --- Build pet personality string ---
  const pet = petResult.data;
  const personality = personalityResult.data;
  let petPersonality = 'No pet data available.';

  if (pet) {
    const petParts: string[] = [
      `Pet name: ${pet.name}`,
      `Species: ${pet.species}`,
      `Level: ${pet.level}`,
      `Current mood: ${pet.mood}`,
    ];

    if (personality) {
      petParts.push(
        `Warmth: ${personality.warmth}`,
        `Humor: ${personality.humor}`,
        `Energy: ${personality.energy_level}`,
        `Empathy: ${personality.empathy}`,
        `Sass: ${personality.sass}`,
        `Curiosity: ${personality.curiosity}`,
        `Mystical: ${personality.mystical}`,
        `Emoji frequency: ${personality.emoji_frequency}`,
        `Sentence length: ${personality.sentence_length}`,
        `Formality: ${personality.formality}`,
      );

      if (personality.couple_dynamics_summary) {
        petParts.push(
          `Couple dynamics: ${personality.couple_dynamics_summary}`,
        );
      }
      if (personality.emotional_patterns) {
        petParts.push(
          `Emotional patterns: ${personality.emotional_patterns}`,
        );
      }
    }

    petPersonality = petParts.join('\n');
  }

  // --- Build recent history string ---
  const recentParts: string[] = [];

  const diaries = recentDiariesResult.data ?? [];
  if (diaries.length > 0) {
    recentParts.push('Recent diary entries:');
    for (const d of diaries) {
      recentParts.push(
        `  - [${d.diary_date}] ${d.title ?? '(untitled)'}: mood=${d.mood ?? 'unknown'}, summary: ${d.ai_summary ?? 'N/A'}`,
      );
    }
  }

  const questions = recentQuestionsResult.data ?? [];
  if (questions.length > 0) {
    recentParts.push('Recent daily questions:');
    for (const q of questions) {
      recentParts.push(
        `  - [${q.question_date}] "${q.question_text}" -> A: "${q.answer_a_text ?? 'no answer'}", B: "${q.answer_b_text ?? 'no answer'}"`,
      );
    }
  }

  const recentHistory =
    recentParts.length > 0
      ? recentParts.join('\n')
      : 'No recent activity.';

  // --- Build destiny context string ---
  const destiny = destinyResult.data;
  let destinyContext = 'No destiny reading available.';

  if (destiny) {
    const destinyParts: string[] = [];
    if (destiny.compatibility_score !== null) {
      destinyParts.push(
        `Compatibility score: ${destiny.compatibility_score}/100`,
      );
    }
    if (destiny.strengths) {
      destinyParts.push(`Strengths: ${destiny.strengths}`);
    }
    if (destiny.challenges) {
      destinyParts.push(`Challenges: ${destiny.challenges}`);
    }
    destinyContext = destinyParts.join('\n');
  }

  return {
    coupleProfile,
    petPersonality,
    recentHistory,
    destinyContext,
  };
}
