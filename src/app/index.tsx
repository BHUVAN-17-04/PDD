import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, ActivityIndicator, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../contexts/AppContext';
import { Colors, Spacing } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../services/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function EntryPoint() {
  const { user, profile, isLoading, isOnboardingCompleted } = useApp();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const [checking, setChecking] = useState(false);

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

    // Step 4: Role-based routing
    // Always do a LIVE Supabase check — never trust stale local cache for routing
    routeByRole();
  }, [isLoading, isOnboardingCompleted, user, profile]);

  const routeByRole = async () => {
    setChecking(true);
    try {
      const email = profile?.email || user?.email;

      if (!email) {
        router.replace('/login');
        return;
      }

      // ── Live Supabase role lookup (authoritative source) ─────────────────
      const { data: dbProfile, error } = await supabase
        .from('profiles')
        .select('account_type, role, is_active')
        .eq('email', email.trim().toLowerCase())
        .maybeSingle();

      let accountType = 'citizen';
      let role = 'citizen';

      if (!error && dbProfile) {
        accountType = dbProfile.account_type || 'citizen';
        role = dbProfile.role || 'citizen';

        // Update cached profile with latest role from DB
        try {
          const cached = await AsyncStorage.getItem('grammapp_user_profile');
          if (cached) {
            const parsed = JSON.parse(cached);
            parsed.account_type = accountType;
            parsed.role = role;
            await AsyncStorage.setItem('grammapp_user_profile', JSON.stringify(parsed));
          }
        } catch (_) {}
      } else {
        // Supabase unreachable — fall back to cached profile role
        accountType = (profile as any)?.account_type || 'citizen';
        role = (profile as any)?.role || 'citizen';
      }

      console.log(`[Router] ${email} → account_type: ${accountType} | role: ${role}`);

      // ── Route by role — NEVER by email string comparison ─────────────────
      if (accountType === 'citizen' || role === 'citizen') {
        router.replace('/(tabs)/home');
      } else {
        // admin / field_worker / all authority roles → admin portal
        router.replace('/admin');
      }
    } catch (err) {
      console.warn('[Router] Role check error, defaulting to login:', err);
      router.replace('/login');
    } finally {
      setChecking(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <View style={[styles.logoCircle, { backgroundColor: colors.primary }]}>
          <Ionicons name="home-sharp" size={48} color={colors.white} />
        </View>
        <Text style={[styles.appName, { color: colors.primary }]}>GrammApp</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {checking ? 'Identifying your account...' : 'Civic Issue Platform for Villages'}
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
