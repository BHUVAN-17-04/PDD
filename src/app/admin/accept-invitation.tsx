import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  SafeAreaView,
  ActivityIndicator,
  useColorScheme,
  ScrollView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { adminService, AdminInvitation } from '../../services/adminService';

export default function AcceptInvitationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const token = (params.token as string) || '';

  const [loading, setLoading] = useState(true);
  const [invitation, setInvitation] = useState<AdminInvitation | null>(null);
  const [error, setError] = useState('');

  const [fullName, setFullName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [designation, setDesignation] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('Invalid or missing invitation token link.');
      setLoading(false);
      return;
    }

    adminService.verifyInvitationToken(token).then((res) => {
      setLoading(false);
      if (res) {
        setInvitation(res);
        if (res.full_name) setFullName(res.full_name);
        if (res.employee_id) setEmployeeId(res.employee_id);
        if (res.designation) setDesignation(res.designation);
      } else {
        setError('This invitation link is invalid, expired, or has already been accepted.');
      }
    });
  }, [token]);

  const handleAccept = async () => {
    setError('');
    if (!password || password.length < 4) {
      setError('Password must be at least 4 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!fullName.trim() || !employeeId.trim()) {
      setError('Please provide your full name and official employee ID.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminService.acceptAdminInvitation(token, password, fullName, employeeId, designation);
      setSubmitting(false);

      if (res.success) {
        alert('Invitation accepted! Account activated successfully.');
        router.replace('/admin' as any);
      } else {
        setError(res.error || 'Failed to activate account.');
      }
    } catch (e: any) {
      setSubmitting(false);
      setError(e?.message || 'Error accepting invitation.');
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.textSecondary, marginTop: 12 }}>Verifying Official Invitation Token...</Text>
      </View>
    );
  }

  if (error || !invitation) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.errorCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Ionicons name="alert-circle-sharp" size={56} color="#EF4444" />
          <Text style={[styles.errorTitle, { color: colors.text }]}>Invalid Invitation Link</Text>
          <Text style={[styles.errorSub, { color: colors.textSecondary }]}>{error || 'The requested invitation token is invalid or expired.'}</Text>

          <Pressable onPress={() => router.replace('/admin/login')} style={[styles.btnPrimary, { backgroundColor: colors.primary, marginTop: 20 }]}>
            <Text style={styles.btnPrimaryText}>Go to Admin Login</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.govTag}>
              <Text style={styles.govTagText}>OFFICIAL INVITATION ACCEPTANCE</Text>
            </View>
            <Text style={[styles.title, { color: colors.text }]}>Activate Official Admin Account</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              You have been authorized by {invitation.created_by_email} to access the GrammApp Admin Portal.
            </Text>
          </View>

          {/* Immutable Permissions Banner */}
          <View style={[styles.permBanner, { backgroundColor: colors.primary + '14', borderColor: colors.primary + '30' }]}>
            <Ionicons name="lock-closed-sharp" size={18} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.permTitle, { color: colors.primary }]}>ASSIGNED IMMUTABLE JURISDICTION & ROLE</Text>
              <Text style={[styles.permSub, { color: colors.text }]}>
                Role: <Text style={{ fontWeight: '800' }}>{invitation.role}</Text> | Scope: <Text style={{ fontWeight: '800' }}>{invitation.mandal_id ? `${invitation.mandal_id}, ` : ''}{invitation.district_id ? `${invitation.district_id}, ` : ''}{invitation.state_id}</Text>
              </Text>
              <Text style={[styles.permNote, { color: colors.textSecondary }]}>
                These administrative permissions were predefined by your inviting authority and cannot be modified.
              </Text>
            </View>
          </View>

          {!!error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-sharp" size={18} color="#EF4444" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Form */}
          <View style={styles.form}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>OFFICIAL EMAIL (PREDEFINED)</Text>
            <View style={[styles.inputBoxDisabled, { backgroundColor: colors.background }]}>
              <Ionicons name="mail-sharp" size={18} color={colors.textSecondary} />
              <Text style={[styles.disabledText, { color: colors.text }]}>{invitation.email}</Text>
            </View>

            <View style={styles.row}>
              <View style={[styles.group, { flex: 1 }]}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>FULL NAME *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                  placeholder="e.g. Srikanth Reddy"
                  placeholderTextColor={colors.textSecondary}
                  value={fullName}
                  onChangeText={setFullName}
                />
              </View>

              <View style={[styles.group, { flex: 1 }]}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>EMPLOYEE ID *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                  placeholder="e.g. GOVT-EMP-1029"
                  placeholderTextColor={colors.textSecondary}
                  value={employeeId}
                  onChangeText={setEmployeeId}
                />
              </View>
            </View>

            <View style={styles.group}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>DESIGNATION</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="e.g. Mandal Educational Officer / Assistant Engineer"
                placeholderTextColor={colors.textSecondary}
                value={designation}
                onChangeText={setDesignation}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.group, { flex: 1 }]}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>SET PASSWORD *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                  placeholder="Minimum 4 characters"
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                />
              </View>

              <View style={[styles.group, { flex: 1 }]}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>CONFIRM PASSWORD *</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                  placeholder="Re-enter password"
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                />
              </View>
            </View>

            <Pressable
              onPress={handleAccept}
              disabled={submitting}
              style={[styles.btnPrimary, { backgroundColor: colors.primary }, submitting && { opacity: 0.7 }]}
            >
              {submitting ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Ionicons name="key-sharp" size={18} color="#FFF" />
                  <Text style={styles.btnPrimaryText}>Activate Account & Enter Portal</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { padding: 20, alignItems: 'center' },
  card: { width: '100%', maxWidth: 580, borderRadius: 16, borderWidth: 1, padding: 24 },
  header: { marginBottom: 16 },
  govTag: { backgroundColor: '#1E3A8A', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4, alignSelf: 'flex-start', marginBottom: 8 },
  govTagText: { color: '#FFF', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  title: { fontSize: 22, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 4 },
  permBanner: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: 10, borderWidth: 1, marginBottom: 18 },
  permTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  permSub: { fontSize: 13, marginTop: 2 },
  permNote: { fontSize: 11, marginTop: 4 },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FEF2F2', padding: 12, borderRadius: 8, marginBottom: 16 },
  errorText: { color: '#EF4444', fontSize: 13, fontWeight: '600', flex: 1 },
  form: { gap: 14 },
  group: { gap: 6 },
  row: { flexDirection: 'row', gap: 12 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  input: { height: 48, borderRadius: 8, borderWidth: 1, paddingHorizontal: 14, fontSize: 14 },
  inputBoxDisabled: { height: 48, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)', paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10, opacity: 0.8 },
  disabledText: { fontSize: 14, fontWeight: '700' },
  btnPrimary: { height: 50, borderRadius: 10, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 10 },
  btnPrimaryText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  errorCard: { width: '100%', maxWidth: 450, borderRadius: 16, borderWidth: 1, padding: 32, alignItems: 'center', textAlign: 'center', alignSelf: 'center', marginTop: 40 },
  errorTitle: { fontSize: 20, fontWeight: '800', marginTop: 16 },
  errorSub: { fontSize: 14, textAlign: 'center', marginTop: 6 },
});
