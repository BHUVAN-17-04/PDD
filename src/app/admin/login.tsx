import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
  useColorScheme,
  SafeAreaView,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { adminService } from '../../services/adminService';

export default function AdminLoginScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [email, setEmail] = useState('');
  const [pinOrPass, setPinOrPass] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');
    if (!email.trim() || !pinOrPass.trim()) {
      setError('Please enter both your Admin Email and Security PIN / Password.');
      return;
    }

    setLoading(true);
    try {
      const res = await adminService.authenticateAdmin(email, pinOrPass);
      setLoading(false);

      if (res.success) {
        router.replace('/admin' as any);
      } else {
        setError(res.error || 'Access Denied: You are not authorized to access this portal.');
      }
    } catch (err: any) {
      setLoading(false);
      setError(err?.message || 'Authentication error.');
    }
  };

  const fillDemoAdmin = () => {
    setEmail('admin@grammapp.gov.in');
    setPinOrPass('1234');
    setError('');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.cardWrapper}>
        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          {/* Header */}
          <View style={styles.logoHeader}>
            <View style={styles.govBadge}>
              <Text style={styles.govBadgeText}>OFFICIAL GOVERNMENT PORTAL</Text>
            </View>
            <View style={styles.iconCircle}>
              <Ionicons name="shield-checkmark-sharp" size={32} color="#1E3A8A" />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>GrammApp Admin Portal</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Restricted Login for Government Officials, District Collectors & Panchayat Officers
            </Text>
          </View>

          {/* Quick Demo Fill Button */}
          <Pressable onPress={fillDemoAdmin} style={styles.demoFillBtn}>
            <Ionicons name="flash-sharp" size={14} color="#3B82F6" />
            <Text style={styles.demoFillText}>Fill Demo Credentials (admin@grammapp.gov.in / 1234)</Text>
          </Pressable>

          {/* Form */}
          <View style={styles.form}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>OFFICIAL EMAIL ADDRESS</Text>
            <View style={[styles.inputBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Ionicons name="mail-outline" size={18} color={colors.textSecondary} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="officer@grammapp.gov.in"
                placeholderTextColor={colors.textSecondary}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <Text style={[styles.label, { color: colors.textSecondary, marginTop: 14 }]}>SECURITY PIN / PASSWORD</Text>
            <View style={[styles.inputBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Ionicons name="key-outline" size={18} color={colors.textSecondary} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Enter 4-digit PIN or Password"
                placeholderTextColor={colors.textSecondary}
                value={pinOrPass}
                onChangeText={setPinOrPass}
                secureTextEntry
              />
            </View>

            {!!error && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-sharp" size={18} color="#EF4444" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <Pressable
              onPress={handleLogin}
              disabled={loading}
              style={[styles.submitBtn, { backgroundColor: colors.primary }, loading && { opacity: 0.7 }]}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Ionicons name="lock-open-sharp" size={18} color="#FFF" />
                  <Text style={styles.submitBtnText}>Authenticate & Launch Portal</Text>
                </>
              )}
            </Pressable>

            <Pressable
              onPress={() => alert('Please contact your inviting administrator or Super Admin to reset your official password.')}
              style={{ alignSelf: 'center', marginTop: 14 }}
            >
              <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: '600' }}>Forgot Password?</Text>
            </Pressable>
          </View>

          {/* Footer Security Note */}
          <View style={[styles.securityNote, { borderTopColor: colors.border }]}>
            <Ionicons name="information-circle-outline" size={14} color={colors.textSecondary} />
            <Text style={[styles.securityNoteText, { color: colors.textSecondary }]}>
              Unauthorized access to government infrastructure logs is monitored and punishable under the IT Act.
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  cardWrapper: { width: '100%', maxWidth: 460 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
  },
  logoHeader: { alignItems: 'center', marginBottom: 20 },
  govBadge: { backgroundColor: '#1E3A8A', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4, marginBottom: 12 },
  govBadgeText: { color: '#FFF', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  iconCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  subtitle: { fontSize: 12, textAlign: 'center', marginTop: 4, lineHeight: 18 },
  demoFillBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#EFF6FF', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, marginBottom: 16 },
  demoFillText: { color: '#2563EB', fontSize: 12, fontWeight: '600' },
  form: { gap: 4 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginBottom: 4 },
  inputBox: { height: 48, borderWidth: 1, borderRadius: 8, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 10 },
  input: { flex: 1, fontSize: 14, fontWeight: '500' },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FEF2F2', borderColor: '#FECACA', borderWidth: 1, padding: 10, borderRadius: 8, marginTop: 10 },
  errorText: { color: '#DC2626', fontSize: 12, flex: 1, fontWeight: '600' },
  submitBtn: { height: 50, borderRadius: 8, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 16 },
  submitBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  securityNote: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 24, paddingTop: 14, borderTopWidth: 1 },
  securityNoteText: { fontSize: 11, flex: 1, lineHeight: 15 },
});
