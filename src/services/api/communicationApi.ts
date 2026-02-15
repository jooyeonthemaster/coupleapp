import type {
  ChatMessage,
  ChatMessageCreatePayload,
  DailyQuestion,
  DailyQuestionAnswer,
  BalanceGame,
  BalanceGameChoice,
} from '@lib/types/communication';
import type { ApiError, PaginatedResponse, PaginationParams } from '@lib/types/api';
import { fetchMany, insertOne, updateOne, rpcCall } from '../supabase/database';

// ---------------------------------------------------------------------------
// Chat Messages
// ---------------------------------------------------------------------------

export async function getChatMessages(
  coupleId: string,
  params: PaginationParams = {},
): Promise<{ data: PaginatedResponse<ChatMessage> | null; error: ApiError | null }> {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 50;
  const offset = (page - 1) * pageSize;

  const { data, error, count } = await fetchMany<ChatMessage>('chat_messages', {
    filters: [{ column: 'couple_id', operator: 'eq', value: coupleId }],
    orderBy: 'created_at',
    ascending: false,
    limit: pageSize,
    offset,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  const items = data ?? [];
  const total = count ?? 0;

  return {
    data: {
      data: items,
      count: total,
      page,
      pageSize,
      hasMore: offset + items.length < total,
    },
    error: null,
  };
}

export async function sendMessage(
  coupleId: string,
  senderId: string,
  payload: ChatMessageCreatePayload,
): Promise<{ data: ChatMessage | null; error: ApiError | null }> {
  const { data, error } = await insertOne<ChatMessage>('chat_messages', {
    couple_id: coupleId,
    sender_id: senderId,
    content: payload.content,
    message_type: payload.message_type ?? 'text',
    media_url: payload.media_url ?? null,
    reply_to_id: payload.reply_to_id ?? null,
    is_read: false,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function markAsRead(
  coupleId: string,
  readerId: string,
): Promise<{ error: ApiError | null }> {
  const { error } = await rpcCall('mark_messages_read', {
    couple_id_param: coupleId,
    reader_id_param: readerId,
  });

  if (error) {
    return {
      error: { code: error.code, message: error.message },
    };
  }

  return { error: null };
}

// ---------------------------------------------------------------------------
// Daily Questions
// ---------------------------------------------------------------------------

export async function getDailyQuestion(
  date: string,
): Promise<{ data: DailyQuestion | null; error: ApiError | null }> {
  const { data, error } = await fetchMany<DailyQuestion>('daily_questions', {
    filters: [{ column: 'date', operator: 'eq', value: date }],
    limit: 1,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  const questions = data ?? [];
  return { data: questions.length > 0 ? questions[0] : null, error: null };
}

export async function answerQuestion(
  questionId: string,
  userId: string,
  coupleId: string,
  answer: string,
): Promise<{ data: DailyQuestionAnswer | null; error: ApiError | null }> {
  const { data, error } = await insertOne<DailyQuestionAnswer>(
    'daily_question_answers',
    {
      question_id: questionId,
      user_id: userId,
      couple_id: coupleId,
      answer,
    },
  );

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

// ---------------------------------------------------------------------------
// Balance Game
// ---------------------------------------------------------------------------

export async function getBalanceGame(
  date: string,
): Promise<{ data: BalanceGame | null; error: ApiError | null }> {
  const { data, error } = await fetchMany<BalanceGame>('balance_games', {
    filters: [{ column: 'date', operator: 'eq', value: date }],
    limit: 1,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  const games = data ?? [];
  return { data: games.length > 0 ? games[0] : null, error: null };
}

export async function submitBalanceChoice(
  gameId: string,
  userId: string,
  coupleId: string,
  choice: 'a' | 'b',
): Promise<{ data: BalanceGameChoice | null; error: ApiError | null }> {
  const { data, error } = await insertOne<BalanceGameChoice>(
    'balance_game_choices',
    {
      game_id: gameId,
      user_id: userId,
      couple_id: coupleId,
      choice,
    },
  );

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}
