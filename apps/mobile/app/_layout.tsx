import { Redirect, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { useAutomaticScreenTracking } from '@/core/analytics/posthog';
import { useAuthStore } from '@/core/auth/auth.store';
import { useForceUpdateRequired } from '@/core/config/app-config';
import { usePushNotificationListeners } from '@/core/notifications/handlers';
import { AppProviders } from '@/providers/app-providers';

void SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const status = useAuthStore((s) => s.status);
  const forceUpdate = useForceUpdateRequired();

  useAutomaticScreenTracking();
  usePushNotificationListeners();

  useEffect(() => {
    if (status !== 'loading') {
      void SplashScreen.hideAsync();
    }
  }, [status]);

  if (forceUpdate) {
    return <Redirect href="/force-update" />;
  }

  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen name="(app)" />
        <Stack.Screen name="force-update" />
        <Stack.Screen name="+not-found" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}
