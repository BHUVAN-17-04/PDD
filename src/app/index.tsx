import React, { useEffect } from 'react';
import { StyleSheet, View, Text, ActivityIndicator, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../contexts/AppContext';
import { Colors, Spacing } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function EntryPoint() {
  const { user, profile, isLoading, isOnboardingCompleted } = useApp();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  useEffect(() => {
    if (isLoading) return;

    // Step 1: Show onboarding on first launch
    if (!isOnboardingCompleted) {
      router.replace('/onboarding');
      return;
    }

    // Step 2: Not logged in → unified login
    if (!user) {
      router.replace('/login');
      return;
    }

    // Step 3: Logged in but no profile → setup
    if (!profile) {
      router.replace('/profile-setup');
      return;
    }

    // Step 4: Role-based routing from DB profile
    const accountType = (profile as any).account_type || 'citizen';
    const role = (profile as any).role || 'citizen';

    if (accountType === 'citizen' || role === 'citizen') {
      router.replace('/(tabs)/home');
    } else {
      // admin / field_worker → admin portal
      // The admin layout reads the role and shows the correct sidebar
      router.replace('/admin');
    }
  }, [isLoading, isOnboardingCompleted, user, profile]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <View style={[styles.logoCircle, { backgroundColor: colors.primary }]}>
          <Ionicons name="home-sharp" size={48} color={colors.white} />
        </View>
        <Text style={[styles.appName, { color: colors.primary }]}>GrammApp</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Civic Issue Platform for Villages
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
  subtitle: { fontSize: 16, marginTop: Spacing.one, fontWeight: '600' },
  loader: { marginTop: Spacing.five },
});
