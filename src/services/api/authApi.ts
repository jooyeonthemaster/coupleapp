import type { Profile, ProfileUpdatePayload } from '@lib/types/user';
import type { ApiError } from '@lib/types/api';
import { fetchOne, updateOne, deleteOne } from '../supabase/database';
import { supabase } from '../supabase/client';

export async function getProfile(
  userId: string,
): Promise<{ data: Profile | null; error: ApiError | null }> {
  const { data, error } = await fetchOne<Profile>(
    'profiles',
    'id',
    userId,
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

export async function updateProfile(
  userId: string,
  payload: ProfileUpdatePayload,
): Promise<{ data: Profile | null; error: ApiError | null }> {
  const updates: Record<string, unknown> = {
    ...payload,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await updateOne<Profile>(
    'profiles',
    'id',
    userId,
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

export async function deleteAccount(
  userId: string,
): Promise<{ error: ApiError | null }> {
  const { error: profileError } = await deleteOne('profiles', 'id', userId);

  if (profileError) {
    return {
      error: {
        code: profileError.code,
        message: profileError.message,
        details: profileError.details ? { raw: profileError.details } : undefined,
      },
    };
  }

  const { error: authError } = await supabase.rpc('delete_user_account', {
    user_id: userId,
  });

  if (authError) {
    return {
      error: {
        code: authError.code,
        message: authError.message,
      },
    };
  }

  return { error: null };
}
