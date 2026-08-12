import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, Pressable,
  ActivityIndicator, useColorScheme, SafeAreaView,
  ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';
import { useApp } from '../contexts/AppContext';

export default function UnifiedLoginScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const { loginWithEmailAndPIN } = useApp();

  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPin = pin.trim();

    if (!trimmedEmail) { setError('Please enter your email address.'); return; }
    if (!trimmedPin) { setError('Please enter your PIN or password.'); return; }

    setLoading(true);
    try {
      const result = await loginWithEmailAndPIN(trimmedEmail, trimmedPin);
      if (!result.success) {
        setError(
          result.error === 'wrong_pin' ? 'Incorrect PIN. Please try again.'
            : result.error || 'Login failed. Check your credentials.'
        );
        setLoading(false);
        return;
      }

      // ── Live Supabase role check — never route by email string ────────────
      // This is the authoritative routing decision. Even if local cache is stale,
      // the DB row is always correct.
      try {
        const { data: dbProfile } = await import('../services/supabase').then(m =>
          m.supabase
            .from('profiles')
            .select('account_type, role')
            .eq('email', trimmedEmail)
            .maybeSingle()
        );

        const accountType = dbProfile?.account_type || result.accountType || 'citizen';
        const role = dbProfile?.role || result.role || 'citizen';

        console.log(`[Login] ${trimmedEmail} → role: ${role} | account_type: ${accountType}`);

        if (accountType === 'citizen' || role === 'citizen') {
          router.replace('/(tabs)/home');
        } else {
          router.replace('/admin');
        }
      } catch {
        // Fallback: use role returned from loginWithEmailAndPIN
        const accountType = result.accountType || 'citizen';
        const role = result.role || 'citizen';
        if (accountType === 'citizen' || role === 'citizen') {
          router.replace('/(tabs)/home');
        } else {
          router.replace('/admin');
        }
      }
    } catch (err: any) {
      setError(err?.message || 'An unexpected error occurred.');
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

          {/* Gov Header Banner */}
          <View style={styles.govBanner}>
            <Text style={styles.govText}>GOVERNMENT OF INDIA — CIVIC PORTAL</Text>
          </View>

          {/* Logo */}
          <View style={styles.logoArea}>
            <View style={[styles.logoCircle, { backgroundColor: colors.primary }]}>
              <Ionicons name="home-sharp" size={44} color="#FFF" />
            </View>
            <Text style={[styles.appName, { color: colors.primary }]}>GrammApp</Text>
            <Text style={[styles.tagline, { color: colors.textSecondary }]}>
              Civic Issue Management Platform
            </Text>
            <Text style={[styles.subTagline, { color: colors.textSecondary }]}>
              Citizens • Authorities • Field Workers
            </Text>
          </View>

          {/* Login Card */}
          <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Sign In</Text>
            <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
              One login for all roles — the system identifies your account automatically.
            </Text>

            {/* Email */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Email Address</Text>
              <View style={[styles.inputRow, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                <Ionicons name="mail-outline" size={18} color={colors.textSecondary} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Enter your email"
                  placeholderTextColor={colors.textSecondary}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                />
              </View>
            </View>

            {/* PIN */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>PIN / Password</Text>
              <View style={[styles.inputRow, { backgroundColor: colors.inputBg, borderColor: colors.border }]}>
                <Ionicons name="lock-closed-outline" size={18} color={colors.textSecondary} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Enter your 4-digit PIN"
                  placeholderTextColor={colors.textSecondary}
                  value={pin}
                  onChangeText={setPin}
                  secureTextEntry={!showPin}
                  keyboardType="default"
                  maxLength={20}
                />
                <Pressable onPress={() => setShowPin(!showPin)}>
                  <Ionicons name={showPin ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textSecondary} />
                </Pressable>
              </View>
            </View>

            {/* Error */}
            {!!error && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={16} color="#DC2626" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Login Button */}
            <Pressable
              style={[styles.loginBtn, { backgroundColor: colors.primary }, loading && { opacity: 0.7 }]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator color="#FFF" size="small" />
                : <>
                    <Ionicons name="log-in-outline" size={20} color="#FFF" />
                    <Text style={styles.loginBtnText}>Sign In</Text>
                  </>
              }
            </Pressable>

            {/* Forgot PIN */}
            <Pressable onPress={() => router.push('/auth/forgot-pin')} style={styles.linkRow}>
              <Text style={[styles.linkText, { color: colors.primary }]}>Forgot PIN?</Text>
            </Pressable>
          </View>

          {/* Register */}
          <View style={styles.registerRow}>
            <Text style={[styles.registerHint, { color: colors.textSecondary }]}>New citizen? </Text>
            <Pressable onPress={() => router.push('/auth/register')}>
              <Text style={[styles.registerLink, { color: colors.primary }]}>Create Account</Text>
            </Pressable>
          </View>

          {/* Demo Accounts Hint */}
          <View style={[styles.demoBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Text style={[styles.demoTitle, { color: colors.textSecondary }]}>Demo Accounts (PIN: 1234)</Text>
            {[
              { email: 'citizen@example.com', label: 'Citizen' },
              { email: 'admin@grammapp.gov.in', label: 'Super Admin' },
              { email: 'district.admin@grammapp.gov.in', label: 'District Authority' },
              { email: 'worker@grammapp.gov.in', label: 'Field Worker' },
            ].map((acc) => (
              <Pressable
                key={acc.email}
                style={styles.demoRow}
                onPress={() => { setEmail(acc.email); setPin('1234'); setError(''); }}
              >
                <Ionicons name="person-circle-outline" size={14} color={colors.textSecondary} />
                <Text style={[styles.demoEmail, { color: colors.textSecondary }]}>
                  {acc.label}: {acc.email}
                </Text>
              </Pressable>
            ))}
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  govBanner: {
    backgroundColor: '#1E3A8A', paddingVertical: 6, paddingHorizontal: 14,
    borderRadius: 6, alignSelf: 'center', marginBottom: 24,
  },
  govText: { color: '#FFF', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  logoArea: { alignItems: 'center', marginBottom: 28 },
  logoCircle: {
    width: 88, height: 88, borderRadius: 44,
    justifyContent: 'center', alignItems: 'center', marginBottom: 12,
    elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15, shadowRadius: 6,
  },
  appName: { fontSize: 34, fontWeight: '900', letterSpacing: 0.5 },
  tagline: { fontSize: 14, fontWeight: '600', marginTop: 4 },
  subTagline: { fontSize: 12, marginTop: 2 },
  card: {
    borderWidth: 1, borderRadius: 16, padding: 24, marginBottom: 16,
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08, shadowRadius: 4,
  },
  cardTitle: { fontSize: 22, fontWeight: '800', marginBottom: 6 },
  cardSub: { fontSize: 13, lineHeight: 18, marginBottom: 20 },
  fieldGroup: { marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12,
  },
  input: { flex: 1, fontSize: 15 },
  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#FEF2F2', borderRadius: 8, padding: 10, marginBottom: 12,
  },
  errorText: { color: '#DC2626', fontSize: 13, flex: 1 },
  loginBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderRadius: 12, paddingVertical: 14, marginBottom: 12,
  },
  loginBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  linkRow: { alignItems: 'center', paddingVertical: 4 },
  linkText: { fontSize: 14, fontWeight: '600' },
  registerRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: 20 },
  registerHint: { fontSize: 14 },
  registerLink: { fontSize: 14, fontWeight: '700' },
  demoBox: { borderWidth: 1, borderRadius: 12, padding: 16 },
  demoTitle: { fontSize: 11, fontWeight: '700', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  demoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  demoEmail: { fontSize: 12 },
});
