import type {
  BaZiChart,
  DestinyReading,
  DailyFortune,
  TarotReading,
  TarotSpread,
  FaceReading,
  PalmReading,
  MBTIAnalysis,
} from '@lib/types/mystic';
import type { ApiError } from '@lib/types/api';
import { fetchOne, fetchMany, rpcCall } from '../supabase/database';

export async function getBaZiChart(
  userId: string,
): Promise<{ data: BaZiChart | null; error: ApiError | null }> {
  const { data, error } = await rpcCall<BaZiChart>('calculate_bazi', {
    user_id_param: userId,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function getDestinyReading(
  userId: string,
  coupleId: string,
): Promise<{ data: DestinyReading | null; error: ApiError | null }> {
  const { data: existing, error: fetchError } = await fetchMany<DestinyReading>(
    'destiny_readings',
    {
      filters: [{ column: 'couple_id', operator: 'eq', value: coupleId }],
      orderBy: 'created_at',
      ascending: false,
      limit: 1,
    },
  );

  if (fetchError) {
    return {
      data: null,
      error: { code: fetchError.code, message: fetchError.message },
    };
  }

  const readings = existing ?? [];
  if (readings.length > 0) {
    return { data: readings[0], error: null };
  }

  const { data: newReading, error: rpcError } = await rpcCall<DestinyReading>(
    'generate_destiny_reading',
    { user_id_param: userId },
  );

  if (rpcError) {
    return {
      data: null,
      error: { code: rpcError.code, message: rpcError.message },
    };
  }

  return { data: newReading, error: null };
}

export async function getDailyFortune(
  coupleId: string,
  date: string,
): Promise<{ data: DailyFortune | null; error: ApiError | null }> {
  const { data: existing, error: fetchError } = await fetchMany<DailyFortune>(
    'daily_fortunes',
    {
      filters: [
        { column: 'couple_id', operator: 'eq', value: coupleId },
        { column: 'fortune_date', operator: 'eq', value: date },
      ],
      limit: 1,
    },
  );

  if (fetchError) {
    return {
      data: null,
      error: { code: fetchError.code, message: fetchError.message },
    };
  }

  const fortunes = existing ?? [];
  if (fortunes.length > 0) {
    return { data: fortunes[0], error: null };
  }

  const { data: newFortune, error: rpcError } = await rpcCall<DailyFortune>(
    'generate_daily_fortune',
    { couple_id_param: coupleId, date_param: date },
  );

  if (rpcError) {
    return {
      data: null,
      error: { code: rpcError.code, message: rpcError.message },
    };
  }

  return { data: newFortune, error: null };
}

export async function getTarotReading(
  userId: string,
  spreadType: TarotSpread,
  question?: string,
): Promise<{ data: TarotReading | null; error: ApiError | null }> {
  const { data, error } = await rpcCall<TarotReading>(
    'generate_tarot_reading',
    {
      user_id_param: userId,
      spread_type_param: spreadType,
      question_param: question ?? null,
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

export async function getFaceReading(
  userId: string,
  imageUrl: string,
): Promise<{ data: FaceReading | null; error: ApiError | null }> {
  const { data, error } = await rpcCall<FaceReading>(
    'generate_face_reading',
    {
      user_id_param: userId,
      image_url_param: imageUrl,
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

export async function getPalmReading(
  userId: string,
  imageUrl: string,
  handType: 'left' | 'right',
): Promise<{ data: PalmReading | null; error: ApiError | null }> {
  const { data, error } = await rpcCall<PalmReading>(
    'generate_palm_reading',
    {
      user_id_param: userId,
      image_url_param: imageUrl,
      hand_type_param: handType,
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

export async function getMBTIAnalysis(
  userId: string,
  coupleId: string,
): Promise<{ data: MBTIAnalysis | null; error: ApiError | null }> {
  const { data: existing, error: fetchError } = await fetchMany<MBTIAnalysis>(
    'mbti_analyses',
    {
      filters: [{ column: 'couple_id', operator: 'eq', value: coupleId }],
      orderBy: 'created_at',
      ascending: false,
      limit: 1,
    },
  );

  if (fetchError) {
    return {
      data: null,
      error: { code: fetchError.code, message: fetchError.message },
    };
  }

  const analyses = existing ?? [];
  if (analyses.length > 0) {
    return { data: analyses[0], error: null };
  }

  const { data: newAnalysis, error: rpcError } = await rpcCall<MBTIAnalysis>(
    'generate_mbti_analysis',
    { user_id_param: userId },
  );

  if (rpcError) {
    return {
      data: null,
      error: { code: rpcError.code, message: rpcError.message },
    };
  }

  return { data: newAnalysis, error: null };
}
