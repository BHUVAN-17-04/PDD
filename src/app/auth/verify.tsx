import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  SafeAreaView,
  ScrollView,
  useColorScheme,
  ActivityIndicator,
  Platform,
  AppState,
  TextInput,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors, Spacing } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../../services/authService';
import { useApp } from '../../contexts/AppContext';

// ── 6-Digit Email OTP Verification Screen ──────────────────────────────────
export default function VerifyScreen() {
  const params = useLocalSearchParams<{ email: string; otp?: string; purpose?: string }>();
  const email = params.email || '';
  const urlOtp = params.otp || '';
  const purpose = params.purpose || 'verification';

  const { setUserFromEmailLink } = useApp();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [enteredOtp, setEnteredOtp] = useState('');
  const [resendLoading, setResendLoading] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(60); // 60s cooldown
  const [expiryCountdown, setExpiryCountdown] = useState(300); // 5-minute expiry timer (300s)
  const [resendSuccess, setResendSuccess] = useState(false);
  const [verifiedSuccess, setVerifiedSuccess] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<TextInput>(null);

  // Auto-verify if 6-digit OTP code passed in URL params
  useEffect(() => {
    if (urlOtp && urlOtp.length === 6 && email && !verifiedSuccess) {
      setEnteredOtp(urlOtp);
      handleVerifyOtp(urlOtp);
    }
  }, [urlOtp, email]);

  // 5-minute OTP Expiry Countdown Timer
  useEffect(() => {
    if (expiryCountdown <= 0 || verifiedSuccess) return;
    const timer = setTimeout(() => setExpiryCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [expiryCountdown, verifiedSuccess]);

  // 60-second Resend Cooldown Timer
  useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = setTimeout(() => setResendCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCountdown]);

  const handleVerifyOtp = async (codeToVerify: string) => {
    if (checkingStatus || verifiedSuccess || !codeToVerify.trim()) return;
    
    if (expiryCountdown <= 0) {
      setError('OTP expired. Please request a new OTP.');
      return;
    }

    if (codeToVerify.length !== 6) {
      setError('Please enter a valid 6-digit OTP code.');
      return;
    }

    setCheckingStatus(true);
    setError('');

    try {
      const res = await authService.verifyEmailOTP(email, codeToVerify);
      if (res.success) {
        setVerifiedSuccess(true);
        if (purpose === 'reset-pin' || purpose === 'forgot-password') {
          setTimeout(() => {
            router.replace({
              pathname: '/auth/reset-pin',
              params: { email },
            });
          }, 600);
        } else {
          setTimeout(() => {
            router.replace({
              pathname: '/auth/login',
              params: { email, verified: 'true' },
            });
          }, 1000);
        }
      } else {
        setError(res.error || 'Incorrect OTP. Please try again.');
      }
    } catch {
      setError('Verification failed. Please try again.');
    } finally {
      setCheckingStatus(false);
    }
  };

  const handleResend = async () => {
    if (resendCountdown > 0 || resendLoading) return;
    setResendLoading(true);
    setResendSuccess(false);
    setError('');

    try {
      const res = await authService.resendEmailOTP(email, purpose);
      if (res.success) {
        setResendCountdown(60);
        setExpiryCountdown(300); // Reset 5-minute expiry timer
        setEnteredOtp('');
        setResendSuccess(true);
      } else {
        setError(res.error || 'Failed to resend OTP. Please try again.');
      }
    } catch {
      setError('Failed to resend OTP. Please try again.');
    } finally {
      setResendLoading(false);
    }
  };


  const formatExpiryTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const maskedEmail = (() => {
    if (!email) return '';
    const [local, domain] = email.split('@');
    if (!domain) return email;
    const visible = local.substring(0, Math.min(3, local.length));
    const stars = '*'.repeat(Math.max(0, local.length - 3));
    return `${visible}${stars}@${domain}`;
  })();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/auth/register'))}
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Email Verification</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Verification Shield Icon */}
        <View style={styles.iconSection}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primary + '18' }]}>
            <Ionicons name="shield-checkmark" size={48} color={colors.primary} />
          </View>
        </View>

        {/* Title & Subtitle */}
        <Text style={[styles.title, { color: colors.text }]}>Enter Verification OTP</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          We sent a 6-digit OTP code to your registering email address:
        </Text>

        {/* Email Badge */}
        <View
          style={[
            styles.emailBadge,
            { backgroundColor: colors.primary + '14', borderColor: colors.primary + '35' },
          ]}
        >
          <Ionicons name="mail" size={16} color={colors.primary} />
          <Text style={[styles.emailText, { color: colors.primary }]}>{email || maskedEmail}</Text>
        </View>

        {/* Expiry Timer Pill */}
        <View
          style={[
            styles.timerPill,
            {
              backgroundColor: expiryCountdown <= 60 ? '#FEF2F2' : colors.primary + '0D',
              borderColor: expiryCountdown <= 60 ? '#FECACA' : colors.primary + '25',
            },
          ]}
        >
          <Ionicons
            name="time-outline"
            size={16}
            color={expiryCountdown <= 60 ? '#DC2626' : colors.primary}
          />
          <Text
            style={[
              styles.timerText,
              { color: expiryCountdown <= 60 ? '#DC2626' : colors.primary },
            ]}
          >
            {expiryCountdown > 0
              ? `OTP expires in ${formatExpiryTime(expiryCountdown)}`
              : 'OTP expired. Please request a new OTP.'}
          </Text>
        </View>

        {/* 6-Digit OTP Code Input Component */}
        <View style={styles.otpContainer}>
          <Text style={[styles.otpInputLabel, { color: colors.text }]}>
            Enter 6-Digit OTP
          </Text>
          <Pressable onPress={() => inputRef.current?.focus()} style={styles.otpBoxesRow}>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const char = enteredOtp[i] || '';
              const isCurrentBox = enteredOtp.length === i;

              return (
                <View
                  key={i}
                  style={[
                    styles.otpBox,
                    {
                      borderColor: error
                        ? '#F44336'
                        : isCurrentBox
                        ? colors.primary
                        : char
                        ? colors.primary
                        : colors.border,
                      borderWidth: isCurrentBox ? 2.5 : 1.5,
                      backgroundColor: isCurrentBox
                        ? colors.primary + '10'
                        : char
                        ? colors.primary + '15'
                        : colors.backgroundElement,
                    },
                  ]}
                >
                  <Text style={[styles.otpChar, { color: colors.text }]}>{char}</Text>
                </View>
              );
            })}
          </Pressable>
          <TextInput
            ref={inputRef}
            style={styles.hiddenInput}
            value={enteredOtp}
            onChangeText={(v) => {
              const cleaned = v.replace(/\D/g, '').substring(0, 6);
              setEnteredOtp(cleaned);
              setError('');
              if (cleaned.length === 6) {
                handleVerifyOtp(cleaned);
              }
            }}
            keyboardType="number-pad"
            maxLength={6}
            autoFocus={true}
          />
        </View>

        {/* Error / Success Feedback */}
        {verifiedSuccess && (
          <View style={[styles.feedbackBox, { backgroundColor: '#F0FDF4', borderColor: '#86EFAC' }]}>
            <Ionicons name="checkmark-circle" size={22} color="#16A34A" />
            <Text style={[styles.feedbackText, { color: '#16A34A', fontWeight: '800' }]}>
              🎉 Email verified successfully! Redirecting...
            </Text>
          </View>
        )}

        {resendSuccess && !verifiedSuccess && (
          <View style={[styles.feedbackBox, { backgroundColor: '#F0FDF4', borderColor: '#86EFAC' }]}>
            <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
            <Text style={[styles.feedbackText, { color: '#16A34A' }]}>
              A new 6-digit OTP has been sent to your email!
            </Text>
          </View>
        )}

        {!!error && (
          <View style={[styles.feedbackBox, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
            <Ionicons name="alert-circle" size={18} color="#F44336" />
            <Text style={[styles.feedbackText, { color: '#DC2626' }]}>{error}</Text>
          </View>
        )}

        {/* Primary Action Button */}
        <Pressable
          onPress={() => handleVerifyOtp(enteredOtp)}
          disabled={checkingStatus || verifiedSuccess || enteredOtp.length !== 6 || expiryCountdown <= 0}
          style={({ pressed }) => [
            styles.submitBtn,
            {
              backgroundColor: colors.primary,
              opacity: checkingStatus || verifiedSuccess || enteredOtp.length !== 6 || expiryCountdown <= 0 ? 0.5 : pressed ? 0.88 : 1,
            },
          ]}
        >
          {checkingStatus ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="shield-checkmark" size={20} color="#FFFFFF" />
              <Text style={styles.submitBtnText}>Verify OTP</Text>
            </View>
          )}
        </Pressable>

        {/* Resend Code Section */}
        <View style={styles.resendSection}>
          {resendCountdown > 0 ? (
            <Text style={[styles.countdownText, { color: colors.textSecondary }]}>
              Resend OTP in{' '}
              <Text style={{ fontWeight: '800', color: colors.primary }}>{resendCountdown}s</Text>
            </Text>
          ) : (
            <Pressable
              onPress={handleResend}
              disabled={resendLoading}
              style={({ pressed }) => [
                styles.resendBtn,
                { borderColor: colors.primary, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              {resendLoading ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="refresh-circle" size={18} color={colors.primary} />
                  <Text style={[styles.resendBtnText, { color: colors.primary }]}>Resend OTP</Text>
                </View>
              )}
            </Pressable>
          )}
        </View>

        {/* Change email option */}
        <Pressable onPress={() => router.replace('/auth/register')} style={styles.changeRow}>
          <Ionicons name="arrow-back" size={14} color={colors.textSecondary} />
          <Text style={[styles.changeText, { color: colors.textSecondary }]}>
            Use a different email address
          </Text>
        </Pressable>

        {/* Login redirect link */}
        <View style={styles.loginRow}>
          <Text style={[styles.loginRowText, { color: colors.textSecondary }]}>Already verified? </Text>
          <Pressable onPress={() => router.replace('/auth/login')}>
            <Text style={[styles.loginLink, { color: colors.primary }]}>Login</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    borderBottomWidth: 1,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800' },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.five,
    alignItems: 'center',
  },

  iconSection: { alignItems: 'center', marginBottom: Spacing.three, marginTop: Spacing.two },
  iconCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
  },

  title: { fontSize: 24, fontWeight: '900', textAlign: 'center', marginBottom: 6 },
  subtitle: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 12 },

  emailBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 24,
    borderWidth: 1,
    marginBottom: Spacing.two,
  },
  emailText: { fontSize: 15, fontWeight: '700' },

  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: Spacing.three,
  },
  timerText: { fontSize: 13, fontWeight: '700' },

  otpContainer: { width: '100%', marginBottom: Spacing.four, alignItems: 'center' },
  otpInputLabel: { fontSize: 14, fontWeight: '700', marginBottom: 12, textAlign: 'center' },
  otpBoxesRow: { flexDirection: 'row', gap: 8, justifyContent: 'center', position: 'relative' },
  otpBox: {
    width: 48,
    height: 56,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  otpChar: { fontSize: 24, fontWeight: '800' },
  hiddenInput: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0,
  },

  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: Spacing.three,
    borderRadius: 12,
    borderWidth: 1,
    width: '100%',
    marginBottom: Spacing.three,
  },
  feedbackText: { fontSize: 13, flex: 1, lineHeight: 18 },

  submitBtn: {
    height: 54,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    marginBottom: Spacing.three,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  resendSection: { alignItems: 'center', marginBottom: Spacing.three, marginTop: Spacing.two },
  countdownText: { fontSize: 14 },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  resendBtnText: { fontSize: 14, fontWeight: '800' },

  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.three,
  },
  changeText: { fontSize: 13, fontWeight: '600' },

  loginRow: { flexDirection: 'row', alignItems: 'center' },
  loginRowText: { fontSize: 14 },
  loginLink: { fontSize: 14, fontWeight: '800', textDecorationLine: 'underline' },
});
