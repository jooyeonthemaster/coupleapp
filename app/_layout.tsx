import { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StyleSheet } from 'react-native';
import { useAuthStore } from '@stores/authStore';
import { useUIStore } from '@stores/uiStore';
import { useCoupleStore } from '@stores/coupleStore';
import { onAuthStateChange, getCurrentSession } from '@services/supabase/auth';
import { supabase } from '@services/supabase/client';
import { getCouple } from '@services/api/coupleApi';
import { ErrorBoundary } from '@components/feedback/ErrorBoundary';
import { Toast } from '@components/feedback/Toast';
import i18n from '@lib/i18n/config';
import { useSettingsStore } from '@stores/settingsStore';
import type { Profile } from '@lib/types/user';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 2,
    },
  },
});

export default function RootLayout() {
  const setSession = useAuthStore((s) => s.setSession);
  const setUser = useAuthStore((s) => s.setUser);
  const setLoading = useAuthStore((s) => s.setLoading);
  const session = useAuthStore((s) => s.session);
  const couple = useCoupleStore((s) => s.couple);
  const setCouple = useCoupleStore((s) => s.setCouple);
  const toastMessage = useUIStore((s) => s.toastMessage);
  const toastType = useUIStore((s) => s.toastType);
  const hideToast = useUIStore((s) => s.hideToast);
  const savedLanguage = useSettingsStore((s) => s.language);

  // Hydrate auth state from Supabase session on mount
  useEffect(() => {
    async function hydrateSession() {
      try {
        const { session } = await getCurrentSession();
        setSession(session);
      } catch {
        setSession(null);
      } finally {
        setLoading(false);
        SplashScreen.hideAsync();
      }
    }

    hydrateSession();
  }, [setSession, setLoading]);

  // Hydrate profile + couple from DB when authenticated but store is empty
  useEffect(() => {
    async function hydrateProfileAndCouple() {
      const userId = session?.user?.id;
      if (!userId) return;

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single();

        if (error || !data) return;

        setUser(data as Profile);

        if (data.couple_id && !couple) {
          const { data: coupleData } = await getCouple(data.couple_id);
          if (coupleData) {
            setCouple(coupleData);
          }
        }
      } catch {
        // Silently fail — profile will be hydrated later
      }
    }

    hydrateProfileAndCouple();
  }, [session?.user?.id, couple, setUser, setCouple]);

  // Listen for auth state changes (sign in, sign out, token refresh)
  useEffect(() => {
    const subscription = onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        setSession(session);
      } else if (event === 'SIGNED_OUT') {
        setSession(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [setSession]);

  // Hydrate i18n language from persisted settings
  useEffect(() => {
    if (savedLanguage && savedLanguage !== i18n.language) {
      i18n.changeLanguage(savedLanguage);
    }
  }, [savedLanguage]);

  const toastVariant =
    toastType === 'success'
      ? 'success'
      : toastType === 'error'
        ? 'error'
        : toastType === 'warning'
          ? 'warning'
          : 'default';

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={styles.container}>
        <QueryClientProvider client={queryClient}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(onboarding)" />
            <Stack.Screen name="(main)" />
            <Stack.Screen name="+not-found" />
          </Stack>
          <Toast
            message={toastMessage ?? ''}
            visible={!!toastMessage}
            variant={toastVariant}
            onDismiss={hideToast}
          />
        </QueryClientProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
