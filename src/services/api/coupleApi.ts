import type { Couple, CoupleUpdatePayload, InviteCode, PartnerProfile } from '@lib/types/couple';
import type { ApiError } from '@lib/types/api';
import { fetchOne, insertOne, updateOne, deleteOne, rpcCall, fetchMany } from '../supabase/database';

export async function createCouple(
  userId: string,
): Promise<{ data: { couple: Couple; inviteCode: InviteCode } | null; error: ApiError | null }> {
  const { data, error } = await rpcCall<{ couple: Couple; invite_code: InviteCode }>(
    'create_couple_with_invite',
    { creator_id: userId },
  );

  if (error) {
    return {
      data: null,
      error: {
        code: error.code,
        message: error.message,
        details: error.details ? { raw: error.details } : undefined,
      },
    };
  }

  if (!data) {
    return {
      data: null,
      error: { code: 'NO_DATA', message: 'Failed to create couple' },
    };
  }

  return {
    data: {
      couple: data.couple,
      inviteCode: data.invite_code,
    },
    error: null,
  };
}

export async function joinCouple(
  userId: string,
  code: string,
): Promise<{ data: Couple | null; error: ApiError | null }> {
  const { data, error } = await rpcCall<Couple>(
    'join_couple_by_invite',
    { joiner_id: userId, invite_code: code },
  );

  if (error) {
    return {
      data: null,
      error: {
        code: error.code,
        message: error.message,
        details: error.details ? { raw: error.details } : undefined,
      },
    };
  }

  return { data, error: null };
}

export async function getCouple(
  coupleId: string,
): Promise<{ data: Couple | null; error: ApiError | null }> {
  const { data, error } = await fetchOne<Couple>(
    'couples',
    'id',
    coupleId,
  );

  if (error) {
    return {
      data: null,
      error: {
        code: error.code,
        message: error.message,
        details: error.details ? { raw: error.details } : undefined,
      },
    };
  }

  return { data, error: null };
}

export async function getPartner(
  coupleId: string,
  currentUserId: string,
): Promise<{ data: PartnerProfile | null; error: ApiError | null }> {
  const { data: couple, error: coupleError } = await fetchOne<Couple>(
    'couples',
    'id',
    coupleId,
  );

  if (coupleError || !couple) {
    return {
      data: null,
      error: coupleError
        ? { code: coupleError.code, message: coupleError.message }
        : { code: 'NOT_FOUND', message: 'Couple not found' },
    };
  }

  const partnerId =
    couple.user1_id === currentUserId ? couple.user2_id : couple.user1_id;

  const { data, error } = await fetchOne<PartnerProfile>(
    'profiles',
    'id',
    partnerId,
    'id, name, nickname, avatar_url, birth_date, gender, mbti',
  );

  if (error) {
    return {
      data: null,
      error: {
        code: error.code,
        message: error.message,
        details: error.details ? { raw: error.details } : undefined,
      },
    };
  }

  return { data, error: null };
}

export async function leaveCouple(
  coupleId: string,
  userId: string,
): Promise<{ error: ApiError | null }> {
  const { data, error } = await rpcCall<boolean>(
    'leave_couple',
    { couple_id_param: coupleId, user_id_param: userId },
  );

  if (error) {
    return {
      error: {
        code: error.code,
        message: error.message,
        details: error.details ? { raw: error.details } : undefined,
      },
    };
  }

  return { error: null };
}

export async function updateCouple(
  coupleId: string,
  payload: CoupleUpdatePayload,
): Promise<{ data: Couple | null; error: ApiError | null }> {
  const updates: Record<string, unknown> = {
    ...payload,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await updateOne<Couple>(
    'couples',
    'id',
    coupleId,
    updates,
  );

  if (error) {
    return {
      data: null,
      error: {
        code: error.code,
        message: error.message,
        details: error.details ? { raw: error.details } : undefined,
      },
    };
  }

  return { data, error: null };
}

export async function getInviteCode(
  coupleId: string,
): Promise<{ data: InviteCode | null; error: ApiError | null }> {
  const { data: codes, error } = await fetchMany<InviteCode>(
    'invite_codes',
    {
      filters: [
        { column: 'couple_id', operator: 'eq', value: coupleId },
        { column: 'used', operator: 'eq', value: false },
      ],
      orderBy: 'created_at',
      ascending: false,
      limit: 1,
    },
  );

  if (error) {
    return {
      data: null,
      error: {
        code: error.code,
        message: error.message,
        details: error.details ? { raw: error.details } : undefined,
      },
    };
  }

  const codeList = codes ?? [];
  return { data: codeList.length > 0 ? codeList[0] : null, error: null };
}
