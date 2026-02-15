import type {
  AuthChangeEvent,
  AuthSession,
  Session,
  Subscription,
} from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { supabase } from './client';

function getRedirectTo(): string {
  if (Platform.OS === 'web') {
    return window.location.origin;
  }
  return 'coupleapp://auth/callback';
}

export async function signInWithEmail(
  email: string,
): Promise<{ error: Error | null }> {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
    },
  });
  return { error: error ? new Error(error.message) : null };
}

export async function verifyOTP(
  email: string,
  token: string,
): Promise<{ session: Session | null; error: Error | null }> {
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: 'email',
  });
  return {
    session: data.session,
    error: error ? new Error(error.message) : null,
  };
}

export async function signInWithGoogle(): Promise<{
  error: Error | null;
}> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: getRedirectTo(),
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });
  return { error: error ? new Error(error.message) : null };
}

export async function signInWithApple(): Promise<{
  error: Error | null;
}> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'apple',
    options: {
      redirectTo: getRedirectTo(),
    },
  });
  return { error: error ? new Error(error.message) : null };
}

export async function signOut(): Promise<{ error: Error | null }> {
  const { error } = await supabase.auth.signOut();
  return { error: error ? new Error(error.message) : null };
}

export async function getCurrentSession(): Promise<{
  session: Session | null;
  error: Error | null;
}> {
  const { data, error } = await supabase.auth.getSession();
  return {
    session: data.session,
    error: error ? new Error(error.message) : null,
  };
}

export function onAuthStateChange(
  callback: (event: AuthChangeEvent, session: AuthSession | null) => void,
): Subscription {
  const { data } = supabase.auth.onAuthStateChange(callback);
  return data.subscription;
}
