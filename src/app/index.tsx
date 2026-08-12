import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, ActivityIndicator, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../contexts/AppContext';
import { Colors, Spacing } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { getCurrentUserProfile, getDashboardRoute, logAuthenticatedUser } from '../utils/authRedirect';

export default function EntryPoint() {
  const { isLoading, isOnboardingCompleted } = useApp();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (isLoading) return;

    if (!isOnboardingCompleted) {
      router.replace('/onboarding');
      return;
    }

    initializeApp();
  }, [isLoading, isOnboardingCompleted]);

  async function initializeApp() {
    setChecking(true);
    try {
      const userProfile = await getCurrentUserProfile();

      if (!userProfile) {
        router.replace('/login');
        return;
      }

      if (!userProfile.is_active) {
        router.replace('/login');
        return;
      }

      const route = getDashboardRoute(userProfile);
      logAuthenticatedUser(userProfile, route);

      router.replace(route as any);
    } catch (err) {
      console.warn('[Root Index] Initialization error:', err);
      router.replace('/login');
    } finally {
      setChecking(false);
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <View style={[styles.logoCircle, { backgroundColor: colors.primary }]}>
          <Ionicons name="home-sharp" size={48} color={colors.white} />
        </View>
        <Text style={[styles.appName, { color: colors.primary }]}>GrammApp</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {checking ? 'Identifying your account & role...' : 'Civic Issue Platform for Villages'}
        </Text>
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { alignItems: 'center' },
  logoCircle: {
    width: 100, height: 100, borderRadius: 50,
    justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.four,
    elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15, shadowRadius: 5,
  },
  appName: { fontSize: 32, fontWeight: '900', letterSpacing: 0.5 },
  subtitle: { fontSize: 16, marginTop: Spacing.one, fontWeight: '600', textAlign: 'center' },
  loader: { marginTop: Spacing.five },
});
