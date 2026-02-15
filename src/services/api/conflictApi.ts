import type {
  Conflict,
  ConflictCreatePayload,
  ConflictArgumentPayload,
} from '@lib/types/communication';
import type { ApiError } from '@lib/types/api';
import { fetchMany, insertOne, rpcCall } from '../supabase/database';

export async function getConflicts(
  coupleId: string,
): Promise<{ data: Conflict[]; error: ApiError | null }> {
  const { data, error } = await fetchMany<Conflict>('conflicts', {
    filters: [{ column: 'couple_id', operator: 'eq', value: coupleId }],
    orderBy: 'created_at',
    ascending: false,
  });

  if (error) {
    return {
      data: [],
      error: { code: error.code, message: error.message },
    };
  }

  return { data: data ?? [], error: null };
}

export async function createConflict(
  coupleId: string,
  plaintiffId: string,
  defendantId: string,
  payload: ConflictCreatePayload,
): Promise<{ data: Conflict | null; error: ApiError | null }> {
  const { data, error } = await insertOne<Conflict>('conflicts', {
    couple_id: coupleId,
    plaintiff_id: plaintiffId,
    defendant_id: defendantId,
    title: payload.title,
    plaintiff_argument: payload.plaintiff_argument,
    status: 'open',
    retrial_count: 0,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function submitArgument(
  conflictId: string,
  role: 'plaintiff' | 'defendant',
  payload: ConflictArgumentPayload,
): Promise<{ data: Conflict | null; error: ApiError | null }> {
  const column = role === 'plaintiff' ? 'plaintiff_argument' : 'defendant_argument';

  const { data, error } = await rpcCall<Conflict>('submit_conflict_argument', {
    conflict_id_param: conflictId,
    argument_column: column,
    argument_text: payload.argument,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function getVerdict(
  conflictId: string,
): Promise<{ data: Conflict | null; error: ApiError | null }> {
  const { data, error } = await rpcCall<Conflict>('generate_verdict', {
    conflict_id_param: conflictId,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}

export async function requestRetrial(
  conflictId: string,
): Promise<{ data: Conflict | null; error: ApiError | null }> {
  const { data, error } = await rpcCall<Conflict>('request_retrial', {
    conflict_id_param: conflictId,
  });

  if (error) {
    return {
      data: null,
      error: { code: error.code, message: error.message },
    };
  }

  return { data, error: null };
}
