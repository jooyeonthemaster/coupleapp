import { useCallback, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getDailyQuestion, answerQuestion } from '@services/api/communicationApi';
import { useAuthStore } from '@stores/authStore';
import { useCoupleStore } from '@stores/coupleStore';
import type { DailyQuestion, DailyQuestionAnswer } from '@lib/types/communication';
import { fetchMany } from '@services/supabase/database';

const DAILY_QUESTION_KEY = 'daily-question';
const QUESTION_ANSWERS_KEY = 'question-answers';
const QUESTION_HISTORY_KEY = 'question-history';

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0];
}

export function useDailyQuestion() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);
  const coupleId = couple?.id ?? '';
  const userId = user?.id ?? '';
  const today = getTodayDate();

  // Fetch today's question
  const {
    data: question,
    isLoading: isLoadingQuestion,
    error: questionError,
  } = useQuery({
    queryKey: [DAILY_QUESTION_KEY, today],
    queryFn: async () => {
      const result = await getDailyQuestion(today);
      if (result.error) throw new Error(result.error.message);
      return result.data;
    },
    enabled: !!coupleId,
  });

  // Fetch answers for today's question
  const {
    data: answers,
    isLoading: isLoadingAnswers,
  } = useQuery({
    queryKey: [QUESTION_ANSWERS_KEY, question?.id, coupleId],
    queryFn: async () => {
      if (!question?.id) return [];
      const { data, error } = await fetchMany<DailyQuestionAnswer>(
        'daily_question_answers',
        {
          filters: [
            { column: 'question_id', operator: 'eq', value: question.id },
            { column: 'couple_id', operator: 'eq', value: coupleId },
          ],
          orderBy: 'created_at',
          ascending: true,
        },
      );
      if (error) throw new Error(error.message);
      return data ?? [];
    },
    enabled: !!question?.id && !!coupleId,
  });

  // Fetch question history (past 30 days)
  const {
    data: history,
    isLoading: isLoadingHistory,
  } = useQuery({
    queryKey: [QUESTION_HISTORY_KEY, coupleId],
    queryFn: async () => {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const fromDate = thirtyDaysAgo.toISOString().split('T')[0];

      const { data, error } = await fetchMany<DailyQuestion>('daily_questions', {
        filters: [
          { column: 'date', operator: 'gte', value: fromDate },
          { column: 'date', operator: 'lt', value: today },
        ],
        orderBy: 'date',
        ascending: false,
        limit: 30,
      });
      if (error) throw new Error(error.message);
      return data ?? [];
    },
    enabled: !!coupleId,
  });

  // Derive answer states
  const myAnswer = useMemo(
    () => answers?.find((a) => a.user_id === userId) ?? null,
    [answers, userId],
  );

  const partnerAnswer = useMemo(
    () => answers?.find((a) => a.user_id !== userId) ?? null,
    [answers, userId],
  );

  const bothAnswered = !!myAnswer && !!partnerAnswer;

  // Submit answer mutation
  const submitMutation = useMutation({
    mutationFn: async (answerText: string) => {
      if (!question?.id) throw new Error('No question available');
      const result = await answerQuestion(question.id, userId, coupleId, answerText);
      if (result.error) throw new Error(result.error.message);
      return result.data!;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [QUESTION_ANSWERS_KEY, question?.id, coupleId],
      });
    },
  });

  const submitAnswer = useCallback(
    (answerText: string) => {
      if (!answerText.trim() || myAnswer) return;
      submitMutation.mutate(answerText.trim());
    },
    [myAnswer, submitMutation],
  );

  // Generate a pseudo pet comment based on answers
  const petComment = useMemo(() => {
    if (!bothAnswered) return null;
    const comments = [
      'You two think so differently, and that is what makes you special!',
      'Great minds do not always think alike... but great hearts do.',
      'I love seeing how you both approach the same question!',
      'This answer combo tells me a lot about your bond.',
      'Every answer helps me understand your love story better.',
    ];
    // Deterministic based on question ID
    const hash = (question?.id ?? '').split('').reduce(
      (acc, c) => acc + c.charCodeAt(0),
      0,
    );
    return comments[hash % comments.length];
  }, [bothAnswered, question?.id]);

  return {
    question,
    myAnswer,
    partnerAnswer,
    bothAnswered,
    submitAnswer,
    isSubmitting: submitMutation.isPending,
    petComment,
    history: history ?? [],
    isLoading: isLoadingQuestion || isLoadingAnswers,
    isLoadingHistory,
    error: questionError ? (questionError as Error).message : null,
    today,
  };
}
