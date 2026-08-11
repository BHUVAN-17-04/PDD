import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  useColorScheme,
  TextInput,
  ActivityIndicator,
  ScrollView,
  Animated,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../contexts/AppContext';
import { Colors, Spacing, ColorScheme } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../../services/authService';
import { t } from '../../translations/i18n';

// ── Blinking Cursor Component ───────────────────────────────────────────────
function BlinkingCursor({ color }: { color: string }) {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 450,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 450,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.Text style={[pinStyles.cursor, { color, opacity }]}>
      |
    </Animated.Text>
  );
}

// ── PIN Box Component ─────────────────────────────────────────────────────────
function PINBoxes({
  value,
  onChange,
  colors,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  colors: ColorScheme;
  error: boolean;
}) {
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);

  return (
    <Pressable onPress={() => inputRef.current?.focus()} style={pinStyles.row}>
      {[0, 1, 2, 3].map((i) => {
        const isCurrentBox = isFocused && value.length === i;
        const isFilled = value.length > i;

        return (
          <View
            key={i}
            style={[
              pinStyles.box,
              {
                borderColor: error
                  ? '#F44336'
                  : isCurrentBox
                  ? colors.primary
                  : isFilled
                  ? colors.primary
                  : colors.border,
                borderWidth: isCurrentBox ? 2.5 : 2,
                backgroundColor: isCurrentBox
                  ? colors.primary + '14'
                  : isFilled
                  ? colors.primary + '18'
                  : colors.backgroundElement,
                shadowColor: isCurrentBox ? colors.primary : 'transparent',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: isCurrentBox ? 0.35 : 0,
                shadowRadius: isCurrentBox ? 6 : 0,
                elevation: isCurrentBox ? 4 : 0,
              },
            ]}
          >
            {isFilled ? (
              <Text style={[pinStyles.dot, { color: colors.text }]}>●</Text>
            ) : isCurrentBox ? (
              <BlinkingCursor color={colors.primary} />
            ) : null}
          </View>
        );
      })}
      {/* Hidden input captures keyboard */}
      <TextInput
        ref={inputRef}
        style={pinStyles.hiddenInput}
        value={value}
        onChangeText={(v) => onChange(v.replace(/\D/g, '').substring(0, 4))}
        keyboardType="number-pad"
        maxLength={4}
        caretHidden
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
      />
    </Pressable>
  );
}

const pinStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 14, justifyContent: 'center', position: 'relative' },
  box: {
    width: 62,
    height: 62,
    borderRadius: 14,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dot: { fontSize: 28 },
  cursor: { fontSize: 26, fontWeight: '300', marginTop: -2 },
  hiddenInput: { position: 'absolute', width: '100%', height: '100%', opacity: 0 },
});

// ── Forgot PIN Modal-style inline flow ────────────────────────────────────────
function ForgotPINView({
  colors,
  onClose,
}: {
  colors: ColorScheme;
  onClose: () => void;
}) {
  const [forgotEmail, setForgotEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSend = async () => {
    setError('');
    const trimmed = forgotEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.sendForgotPINLink(trimmed);
      if (res.success) {
        onClose();
        router.push({
          pathname: '/auth/verify',
          params: { email: trimmed, purpose: 'reset-pin' },
        });
      } else if (res.error === 'email_not_registered') {
        setError('This email is not registered. Please register as a new user.');
      } else {
        setError(res.error || 'Failed to send reset link. Please try again.');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };


  return (
    <View style={[forgotStyles.container, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
      <View style={forgotStyles.header}>
        <Text style={[forgotStyles.title, { color: colors.text }]}>Forgot PIN</Text>
        <Pressable onPress={onClose} style={forgotStyles.closeBtn}>
          <Ionicons name="close" size={22} color={colors.textSecondary} />
        </Pressable>
      </View>

      <Text style={[forgotStyles.sub, { color: colors.textSecondary }]}>
        Enter your registered email address and we'll send a 6-digit OTP code to your Gmail to reset your PIN.
      </Text>
      <Text style={[forgotStyles.label, { color: colors.textSecondary }]}>Email Address</Text>

          <TextInput
            style={[forgotStyles.input, { borderColor: error ? '#F44336' : colors.border, backgroundColor: colors.backgroundElement, color: colors.text }]}
            value={forgotEmail}
            onChangeText={(v) => { setForgotEmail(v); setError(''); }}
            placeholder="your@email.com"
            placeholderTextColor={colors.textSecondary}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          {!!error && (
            <View style={[forgotStyles.errorBox, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
              <Ionicons name="alert-circle" size={14} color="#F44336" />
              <Text style={forgotStyles.errorText}>{error}</Text>
            </View>
          )}
          <Pressable
            onPress={handleSend}
            disabled={loading}
            style={({ pressed }) => [forgotStyles.sendBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="send" size={16} color="#fff" />
                <Text style={forgotStyles.sendBtnText}>Send Reset OTP Code</Text>
              </View>
            )}

          </Pressable>
    </View>
  );
}



const forgotStyles = StyleSheet.create({
  container: {
    borderRadius: 20,
    borderWidth: 1,
    padding: Spacing.three,
    marginBottom: Spacing.three,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.two },
  title: { fontSize: 18, fontWeight: '800' },
  closeBtn: { padding: 4 },
  sub: { fontSize: 13, lineHeight: 18, marginBottom: Spacing.two },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  input: { height: 50, borderRadius: 12, borderWidth: 1.5, paddingHorizontal: Spacing.three, fontSize: 15, marginBottom: Spacing.two },
  errorBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, padding: Spacing.two, borderRadius: 8, borderWidth: 1, marginBottom: Spacing.two },
  errorText: { color: '#DC2626', fontSize: 11, flex: 1, lineHeight: 16 },
  sendBtn: { height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  sendBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  sentBox: { alignItems: 'center', paddingVertical: Spacing.three },
  sentIcon: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.two },
  sentTitle: { fontSize: 18, fontWeight: '900', marginBottom: 8 },
  sentSub: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: Spacing.three },
  doneBtn: { paddingVertical: 12, paddingHorizontal: 40, borderRadius: 12 },
  doneBtnText: { color: '#fff', fontSize: 15, fontWeight: '800' },
});

// ── Login Screen ──────────────────────────────────────────────────────────────
export default function LoginScreen() {
  const params = useLocalSearchParams<{ email?: string; verified?: string }>();
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [errorType, setErrorType] = useState<'' | 'not_registered' | 'wrong_pin' | 'not_verified' | 'general'>('');
  const [loading, setLoading] = useState(false);
  const [otpLoginLoading, setOtpLoginLoading] = useState(false);
  const [showForgotPIN, setShowForgotPIN] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [verificationResent, setVerificationResent] = useState(false);
  const [verifiedBanner, setVerifiedBanner] = useState(false);

  useEffect(() => {
    if (params.email) {
      setEmail(params.email);
    }
    if (params.verified === 'true') {
      setVerifiedBanner(true);
    }
  }, [params.email, params.verified]);

  const handleLoginWithOTP = async () => {
    setError('');
    setErrorType('');
    setVerificationResent(false);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !isEmailValid(trimmed)) {
      setError(t('auth.invalidEmailErr'));
      setErrorType('general');
      return;
    }
    setOtpLoginLoading(true);
    try {
      const res = await authService.sendLoginOTP(trimmed);
      if (res.success) {
        router.push({
          pathname: '/auth/verify',
          params: { email: trimmed, purpose: 'login' },
        });
      } else if (res.error === 'email_not_registered') {
        setError('Email is not registered. Please create an account.');
        setErrorType('not_registered');
      } else {
        setError(res.error || 'Failed to send login code. Please try again.');
        setErrorType('general');
      }
    } catch {
      setError('Something went wrong. Please try again.');
      setErrorType('general');
    } finally {
      setOtpLoginLoading(false);
    }
  };


  const { updateProfile, language, changeLanguage } = useApp();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const languages = [
    { code: 'en', label: 'EN' },
    { code: 'te', label: 'తె' },
    { code: 'hi', label: 'हि' },
    { code: 'ta', label: 'த' },
  ];

  const isEmailValid = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

  const handleLogin = async () => {
    setError('');
    setErrorType('');
    setVerificationResent(false);

    if (!email.trim()) {
      setError(t('auth.enterEmailErr'));
      setErrorType('general');
      return;
    }
    if (!isEmailValid(email)) {
      setError(t('auth.invalidEmailErr'));
      setErrorType('general');
      return;
    }
    if (pin.length !== 4) {
      setError(t('auth.enterPinErr'));
      setErrorType('general');
      return;
    }

    setLoading(true);
    try {
      const result = await authService.loginWithEmailAndPIN(email.trim().toLowerCase(), pin);

      if (result.success && result.profile) {
        updateProfile(result.profile).catch(() => {});
        router.replace('/(tabs)/home');
        return;
      } else if (result.error === 'email_not_registered') {
        setError('Email is not registered. Please create an account.');
        setErrorType('not_registered');
      } else if (result.error === 'wrong_pin') {
        setError(t('auth.wrongPinErr'));
        setErrorType('wrong_pin');
        setPin('');
      } else if (result.error === 'email_not_verified') {
        setError(t('auth.notVerifiedErr'));
        setErrorType('not_verified');
      } else {
        setError(result.error || t('auth.generalError'));
        setErrorType('general');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred. Please try again.');
      setErrorType('general');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setResendingVerification(true);
    try {
      await authService.resendVerificationEmail(email.trim().toLowerCase(), 'verify');
      setResendingVerification(false);
      router.push('/auth/verify');
    } catch {
      setError('Failed to resend verification email.');
      setResendingVerification(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.kav}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Language bar */}
          <View style={styles.topBar}>
            <Ionicons name="language-sharp" size={15} color={colors.textSecondary} />
            <View style={styles.langRow}>
              {languages.map((l) => (
                <Pressable
                  key={l.code}
                  onPress={() => changeLanguage(l.code)}
                  style={[
                    styles.langChip,
                    { borderColor: colors.border },
                    language === l.code && { backgroundColor: colors.primary, borderColor: colors.primary },
                  ]}
                >
                  <Text style={[styles.langChipText, { color: language === l.code ? '#fff' : colors.textSecondary }]}>
                    {l.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Logo */}
          <View style={styles.logoSection}>
            <View style={[styles.logoCircle, { backgroundColor: colors.primary }]}>
              <Ionicons name="home-sharp" size={34} color="#fff" />
            </View>
            <Text style={[styles.appName, { color: colors.primary }]}>GrammApp</Text>
            <Text style={[styles.tagline, { color: colors.textSecondary }]}>{t('auth.tagline')}</Text>
          </View>

          {/* Forgot PIN inline panel */}
          {showForgotPIN && (
            <ForgotPINView colors={colors} onClose={() => setShowForgotPIN(false)} />
          )}

          {/* Login Card */}
          {!showForgotPIN && (
            <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>{t('auth.welcomeBack')}</Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                {t('auth.signInSub')}
              </Text>

              {verifiedBanner && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 10, borderWidth: 1, backgroundColor: '#ECFDF5', borderColor: '#10B981', marginBottom: 16 }}>
                  <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                  <Text style={{ color: '#065F46', fontSize: 13, fontWeight: '700', flex: 1 }}>
                    Email Verified Successfully! Please enter your 4-digit PIN to login.
                  </Text>
                </View>
              )}

              {/* Email */}
              <Text style={[styles.label, { color: colors.textSecondary }]}>{t('auth.emailLabel')}</Text>
              <View style={[styles.inputRow, { borderColor: isEmailValid(email) ? colors.primary : colors.border, backgroundColor: colors.backgroundElement }]}>
                <Ionicons name="mail-outline" size={18} color={colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={[styles.textInput, { color: colors.text }]}
                  value={email}
                  onChangeText={(v) => { setError(''); setErrorType(''); setEmail(v); }}
                  placeholder="your@email.com"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  returnKeyType="next"
                />
                {isEmailValid(email) && (
                  <Ionicons name="checkmark-circle" size={18} color={colors.primary} style={{ marginRight: 12 }} />
                )}
              </View>

              {/* PIN */}
              <Text style={[styles.label, { color: colors.textSecondary }]}>{t('auth.pinLabel')}</Text>
              <View style={{ marginBottom: Spacing.three }}>
                <PINBoxes
                  value={pin}
                  onChange={(v) => { setError(''); setErrorType(''); setPin(v); }}
                  colors={colors}
                  error={errorType === 'wrong_pin'}
                />
              </View>

              {/* Error box */}
              {!!error && (
                <View style={[styles.errorBox, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
                  <Ionicons name="alert-circle" size={14} color="#F44336" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {/* Resend verification (when email not verified) */}
              {errorType === 'not_verified' && !verificationResent && (
                <Pressable
                  onPress={handleResendVerification}
                  disabled={resendingVerification}
                  style={[styles.resendBtn, { borderColor: colors.primary }]}
                >
                  {resendingVerification ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Text style={[styles.resendBtnText, { color: colors.primary }]}>
                      {t('auth.resendVerification')}
                    </Text>
                  )}
                </Pressable>
              )}

              {/* Verification resent success */}
              {verificationResent && (
                <View style={[styles.successBox, { backgroundColor: '#F0FDF4', borderColor: '#86EFAC' }]}>
                  <Ionicons name="checkmark-circle" size={14} color="#16A34A" />
                  <Text style={styles.successText}>{t('auth.verificationResent')}</Text>
                </View>
              )}

              {/* Register link when not registered */}
              {errorType === 'not_registered' && (
                <Pressable
                  onPress={() => router.push('/auth/register')}
                  style={[styles.resendBtn, { borderColor: colors.primary, backgroundColor: colors.primary + '15' }]}
                >
                  <Ionicons name="person-add-outline" size={16} color={colors.primary} />
                  <Text style={[styles.resendBtnText, { color: colors.primary }]}>
                    Create New Account →
                  </Text>
                </Pressable>
              )}

              {/* Login button */}
              <Pressable
                onPress={handleLogin}
                disabled={loading || otpLoginLoading}
                style={({ pressed }) => [styles.actionBtn, { backgroundColor: colors.primary, opacity: pressed || loading || otpLoginLoading ? 0.85 : 1 }]}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <View style={styles.btnInner}>
                    <Ionicons name="lock-open" size={17} color="#fff" />
                    <Text style={styles.actionBtnText}>{t('auth.loginBtn')}</Text>
                  </View>
                )}
              </Pressable>

              {/* Login with Gmail OTP Button */}
              <Pressable
                onPress={handleLoginWithOTP}
                disabled={loading || otpLoginLoading}
                style={({ pressed }) => [
                  styles.actionBtn,
                  {
                    backgroundColor: 'transparent',
                    borderWidth: 1.5,
                    borderColor: colors.primary,
                    marginTop: 10,
                    opacity: pressed || loading || otpLoginLoading ? 0.85 : 1,
                  },
                ]}
              >
                {otpLoginLoading ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <View style={styles.btnInner}>
                    <Ionicons name="mail" size={17} color={colors.primary} />
                    <Text style={[styles.actionBtnText, { color: colors.primary }]}>Login with Gmail OTP</Text>
                  </View>
                )}
              </Pressable>

              {/* Forgot PIN */}
              <Pressable
                style={styles.forgotRow}
                onPress={() => setShowForgotPIN(true)}
              >
                <Text style={[styles.forgotText, { color: colors.textSecondary }]}>{t('auth.forgotPin')}</Text>
              </Pressable>
            </View>
          )}


          {/* Register CTA */}
          <View style={styles.registerRow}>
            <Text style={[styles.noAccountText, { color: colors.textSecondary }]}>{t('auth.newUser')} </Text>
            <Pressable onPress={() => router.push('/auth/register')}>
              <Text style={[styles.registerLink, { color: colors.primary }]}>{t('auth.registerHere')}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  kav: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
    justifyContent: 'space-between',
  },

  // Top bar
  topBar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginBottom: Spacing.two },
  langRow: { flexDirection: 'row', gap: 6 },
  langChip: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 20, borderWidth: 1 },
  langChipText: { fontSize: 12, fontWeight: '700' },

  // Logo
  logoSection: { alignItems: 'center', marginBottom: Spacing.three },
  logoCircle: {
    width: 68, height: 68, borderRadius: 34,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 6,
    shadowColor: '#000', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15, shadowRadius: 6, elevation: 4,
  },
  appName: { fontSize: 24, fontWeight: '900', marginBottom: 2 },
  tagline: { fontSize: 12, fontStyle: 'italic' },

  // Card
  card: {
    borderRadius: 20, borderWidth: 1,
    padding: Spacing.three,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 8, elevation: 3,
    marginBottom: Spacing.three,
  },
  cardTitle: { fontSize: 20, fontWeight: '900', marginBottom: 4 },
  cardSub: { fontSize: 12, lineHeight: 17, marginBottom: Spacing.three },

  // Label
  label: { fontSize: 12, fontWeight: '600', marginBottom: 6 },

  // Input row
  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 12, borderWidth: 1.5,
    height: 52, marginBottom: Spacing.two,
  },
  inputIcon: { marginLeft: 14 },
  textInput: { flex: 1, paddingHorizontal: 10, fontSize: 15, fontWeight: '500' },

  // Error / Success
  errorBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 6,
    padding: Spacing.two, borderRadius: 8, borderWidth: 1, marginBottom: Spacing.two,
  },
  errorText: { color: '#DC2626', fontSize: 11, flex: 1, lineHeight: 16 },
  successBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 6,
    padding: Spacing.two, borderRadius: 8, borderWidth: 1, marginBottom: Spacing.two,
  },
  successText: { color: '#16A34A', fontSize: 11, flex: 1, lineHeight: 16 },

  // Resend / secondary button
  resendBtn: {
    height: 44, borderRadius: 10, borderWidth: 1.5,
    justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.two,
  },
  resendBtnText: { fontSize: 13, fontWeight: '700' },

  // Login button
  actionBtn: {
    height: 52, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#2E7D32', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22, shadowRadius: 6, elevation: 4,
    marginTop: Spacing.one,
  },
  btnInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionBtnText: { color: '#fff', fontSize: 15, fontWeight: '800', letterSpacing: 1.5 },

  // Forgot PIN
  forgotRow: { alignItems: 'center', marginTop: Spacing.two },
  forgotText: { fontSize: 12, fontWeight: '600', textDecorationLine: 'underline' },

  // Register CTA
  registerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  noAccountText: { fontSize: 14 },
  registerLink: { fontSize: 14, fontWeight: '800', textDecorationLine: 'underline' },
});
