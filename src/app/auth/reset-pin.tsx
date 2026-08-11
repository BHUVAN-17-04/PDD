import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  SafeAreaView,
  ScrollView,
  useColorScheme,
  TextInput,
  ActivityIndicator,
  Animated,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../contexts/AppContext';
import { Colors, Spacing, ColorScheme } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../../services/authService';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PENDING_EMAIL_KEY = 'grammapp_pending_email';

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
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  colors: ColorScheme;
  error?: boolean;
  label: string;
}) {
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);

  return (
    <View style={{ marginBottom: Spacing.three }}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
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
    </View>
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

// ── Reset PIN Screen ──────────────────────────────────────────────────────────
export default function ResetPINScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const router = useRouter();
  const { loginWithEmailAndPIN } = useApp();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [email, setEmail] = useState(params.email || '');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Load email from AsyncStorage if not passed as param
  useEffect(() => {
    const loadEmail = async () => {
      if (!email) {
        const stored = await AsyncStorage.getItem(PENDING_EMAIL_KEY);
        if (stored) setEmail(stored);
      }
    };
    loadEmail();
  }, []);

  const handleReset = async () => {
    setError('');

    if (newPin.length !== 4) {
      setError('PIN must contain exactly 4 digits.');
      return;
    }
    if (newPin !== confirmPin) {
      setError('PINs do not match. Please try again.');
      return;
    }
    if (!email) {
      setError('Unable to determine your email. Please request a new reset link.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.resetPIN(email, newPin);
      if (res.success) {
        setSuccess(true);
        // Clean up stored email
        await AsyncStorage.removeItem(PENDING_EMAIL_KEY);
      } else {
        setError(res.error || 'Failed to reset PIN. Please try again.');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.successContainer}>
          <View style={[styles.successIcon, { backgroundColor: '#F0FDF4' }]}>
            <Ionicons name="checkmark-circle" size={64} color="#16A34A" />
          </View>
          <Text style={[styles.successTitle, { color: colors.text }]}>PIN Reset Successful!</Text>
          <Text style={[styles.successSub, { color: colors.textSecondary }]}>
            Your 4-digit PIN has been updated. You can now login with your new PIN.
          </Text>
          <Pressable
            onPress={() => router.replace('/auth/login')}
            style={[styles.goLoginBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.goLoginText}>Go to Login</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => router.replace('/auth/login')}
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Reset PIN</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Icon */}
        <View style={styles.iconSection}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primary + '20' }]}>
            <Ionicons name="lock-closed" size={48} color={colors.primary} />
          </View>
        </View>

        {/* Title */}
        <Text style={[styles.title, { color: colors.text }]}>Reset Your PIN</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Create a new 4-digit PIN for your account.
        </Text>

        {/* Email display */}
        {!!email && (
          <View style={[styles.emailBadge, { backgroundColor: colors.backgroundElement, borderColor: colors.border }]}>
            <Ionicons name="mail-outline" size={14} color={colors.textSecondary} />
            <Text style={[styles.emailText, { color: colors.textSecondary }]}>{email}</Text>
          </View>
        )}

        {/* Security info */}
        <View style={[styles.securityNote, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '30' }]}>
          <Ionicons name="shield-checkmark" size={18} color={colors.primary} />
          <Text style={[styles.securityText, { color: colors.primary }]}>
            Your new PIN will be stored securely as a hash. It's never stored in plain text.
          </Text>
        </View>

        {/* New PIN */}
        <PINBoxes
          label="Create New PIN"
          value={newPin}
          onChange={(v) => { setError(''); setNewPin(v); }}
          colors={colors}
          error={!!error && newPin.length < 4}
        />

        {/* Confirm PIN */}
        <PINBoxes
          label="Confirm New PIN"
          value={confirmPin}
          onChange={(v) => { setError(''); setConfirmPin(v); }}
          colors={colors}
          error={!!error && confirmPin.length > 0 && newPin !== confirmPin}
        />

        {/* Error */}
        {!!error && (
          <View style={[styles.errorBox, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
            <Ionicons name="alert-circle" size={14} color="#F44336" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Reset button */}
        <Pressable
          onPress={handleReset}
          disabled={loading || newPin.length !== 4 || confirmPin.length !== 4}
          style={({ pressed }) => [
            styles.resetBtn,
            {
              backgroundColor:
                newPin.length === 4 && confirmPin.length === 4
                  ? colors.primary
                  : colors.backgroundElement,
              opacity: pressed || loading ? 0.85 : 1,
            },
          ]}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons
                name="lock-closed"
                size={18}
                color={newPin.length === 4 && confirmPin.length === 4 ? '#fff' : colors.textSecondary}
              />
              <Text
                style={[
                  styles.resetBtnText,
                  {
                    color: newPin.length === 4 && confirmPin.length === 4 ? '#fff' : colors.textSecondary,
                  },
                ]}
              >
                RESET PIN
              </Text>
            </View>
          )}
        </Pressable>

        {/* Cancel link */}
        <Pressable
          onPress={() => router.replace('/auth/login')}
          style={styles.cancelRow}
        >
          <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Cancel and return to Login</Text>
        </Pressable>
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

  iconSection: { marginBottom: Spacing.three, marginTop: Spacing.two },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },

  title: { fontSize: 26, fontWeight: '900', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.two },

  emailBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: Spacing.three,
  },
  emailText: { fontSize: 13, fontWeight: '600' },

  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: Spacing.three,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: Spacing.four,
    alignSelf: 'stretch',
  },
  securityText: { fontSize: 13, flex: 1, lineHeight: 18, fontWeight: '500' },

  label: { fontSize: 13, fontWeight: '600', marginBottom: 8 },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    padding: Spacing.two,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: Spacing.two,
    alignSelf: 'stretch',
  },
  errorText: { color: '#DC2626', fontSize: 11, flex: 1, lineHeight: 16 },

  resetBtn: {
    height: 56,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'stretch',
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
    marginBottom: Spacing.two,
  },
  resetBtnText: { fontSize: 16, fontWeight: '800', letterSpacing: 1 },

  cancelRow: { alignItems: 'center', marginTop: Spacing.two },
  cancelText: { fontSize: 13, fontWeight: '600', textDecorationLine: 'underline' },

  // Success state
  successContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  successIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  successTitle: { fontSize: 24, fontWeight: '900', textAlign: 'center', marginBottom: 12 },
  successSub: { fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.four },
  goLoginBtn: {
    height: 52,
    paddingHorizontal: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  goLoginText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
