import { Stack, ThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import { useColorScheme, Platform } from 'react-native';
import { AppProvider, useApp } from '../contexts/AppContext';
import * as SplashScreen from 'expo-splash-screen';
import * as Linking from 'expo-linking';
import { useEffect, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { authService, isEmailSignInLink } from '../services/authService';

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { language, setUserFromEmailLink } = useApp();
  const router = useRouter();

  /**
   * Handles an incoming URL that may be a Firebase email sign-in link.
   * Called both on app launch (cold start from email link) and when the
   * app is already open and the link opens in the foreground.
   */
  const handleIncomingUrl = useCallback(
    async (url: string | null) => {
      if (!url) return;

      // Only process Firebase email sign-in links
      if (!isEmailSignInLink(url)) return;

      try {
        const result = await authService.handleEmailLinkSignIn(url);

        if (!result.success) {
          // Link is invalid or expired — navigate to login with an error state
          console.warn('[DeepLink] Email link sign-in failed:', result.error);
          router.replace('/auth/login');
          return;
        }

        if (result.linkType === 'verify') {
          // Email verified — log user in and go to Home
          if (result.profile) {
            await setUserFromEmailLink(result.profile);
          }
          if (Platform.OS === 'web' && typeof window !== 'undefined') {
            window.location.href = '/(tabs)/home';
          } else {
            router.replace('/(tabs)/home');
          }
        } else if (result.linkType === 'reset-pin') {
          // Forgot PIN flow — navigate to Reset PIN screen
          router.replace('/auth/reset-pin');
        }
      } catch (err) {
        console.warn('[DeepLink] Error handling email link:', err);
        router.replace('/auth/login');
      }
    },
    [router, setUserFromEmailLink]
  );

  useEffect(() => {
    // Prevent 'Blocked aria-hidden on an element because its descendant retained focus' warning on Web
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined') {
      const handleWebScreenChange = () => {
        if (document.activeElement && document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      };
      window.addEventListener('popstate', handleWebScreenChange);
      return () => {
        window.removeEventListener('popstate', handleWebScreenChange);
      };
    }
  }, []);

  useEffect(() => {
    // Handle the initial URL if app was opened from a cold start via email link
    Linking.getInitialURL().then((url) => {
      const initialUrl = url || (typeof window !== 'undefined' && window.location?.href ? window.location.href : null);
      if (initialUrl) handleIncomingUrl(initialUrl);
    });

    // Handle URL events when app is already open (foreground)
    const subscription = Linking.addEventListener('url', ({ url }) => {
      handleIncomingUrl(url);
    });

    return () => {
      subscription.remove();
    };
  }, [handleIncomingUrl]);

  return (
    <ThemeProvider key={language} value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack key={language} screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding/index" />
        <Stack.Screen name="auth/login" />
        <Stack.Screen name="auth/register" />
        <Stack.Screen name="auth/verify" />
        <Stack.Screen name="auth/reset-pin" />
        <Stack.Screen name="profile-setup/index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="complaint/[id]" />
        <Stack.Screen name="notifications/index" />
        <Stack.Screen name="emergency/index" />
        <Stack.Screen name="location/index" />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  useEffect(() => {
    // Hide splash screen after initialization
    const hideSplash = async () => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      await SplashScreen.hideAsync().catch(() => {});
    };
    hideSplash();
  }, []);

  return (
    <AppProvider>
      <RootLayoutNav />
    </AppProvider>
  );
}
