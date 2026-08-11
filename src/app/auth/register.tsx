import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useColorScheme,
  TextInput,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, ColorScheme } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../../services/authService';
import { locationService } from '../../services/locationService';
import { validatePincodeForState } from '../../utils/locationPincode';
import { ALL_INDIAN_STATES, ALL_INDIAN_DISTRICTS } from '../../constants/allLocations';


// ── Andhra Pradesh Location Data ──────────────────────────────────────────────
const LOCATION_DATA: Record<string, Record<string, Record<string, string[]>>> = {
  'Andhra Pradesh': {
    Guntur: {
      Medikonduru: ['Korrapadu', 'Medikonduru', 'Perecherla', 'Ippatam'],
      Guntur: ['Brodipeta', 'Arundelpet', 'Nallapadu', 'Pedakakani'],
      Tenali: ['Tenali', 'Kollipara', 'Duggirala', 'Vemuru'],
    },
    Krishna: {
      Vijayawada: ['Benz Circle Area', 'Governorpet', 'Patamata', 'Moghalrajpuram'],
      Machilipatnam: ['Machilipatnam', 'Guduru', 'Pedana', 'Avanigadda'],
    },
    Visakhapatnam: {
      Visakhapatnam: ['MVP Colony', 'Gajuwaka', 'Bheemunipatnam', 'Anakapalle'],
      Bheemunipatnam: ['Bheemunipatnam', 'Sabbavaram', 'Padmanabham'],
    },
  },
  Telangana: {
    Hyderabad: {
      'Secunderabad': ['Secunderabad', 'Trimulgherry', 'Malkajgiri'],
      Medchal: ['Medchal', 'Kompally', 'Quthbullapur'],
    },
    Warangal: {
      Warangal: ['Warangal', 'Kazipet', 'Hanamkonda'],
    },
  },
  'Tamil Nadu': {
    Chennai: {
      Chennai: ['Adyar', 'Anna Nagar', 'Velachery', 'Tambaram'],
    },
  },
  Maharashtra: {
    Pune: {
      Pune: ['Shivajinagar', 'Kothrud', 'Hadapsar', 'Baner'],
    },
  },
};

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
      <Text style={[formStyles.label, { color: colors.textSecondary }]}>{label}</Text>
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
  row: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'center',
    position: 'relative',
  },
  box: {
    width: 60,
    height: 60,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dot: { fontSize: 26 },
  cursor: { fontSize: 24, fontWeight: '300', marginTop: -2 },
  hiddenInput: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0,
  },
});

// ── Dropdown Component ────────────────────────────────────────────────────────
function DropdownField({
  label,
  value,
  options,
  onSelect,
  placeholder,
  colors,
  disabled = false,
}: {
  label: string;
  value: string;
  options: string[];
  onSelect: (v: string) => void;
  placeholder: string;
  colors: ColorScheme;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [filterText, setFilterText] = useState('');

  const filteredOptions = filterText.trim()
    ? options.filter((o) => o.toLowerCase().includes(filterText.trim().toLowerCase()))
    : options;

  return (
    <View style={{ marginBottom: Spacing.three }}>
      <Text style={[formStyles.label, { color: colors.textSecondary }]}>{label}</Text>
      <Pressable
        onPress={() => {
          if (!disabled) {
            setOpen(!open);
            setFilterText('');
          }
        }}
        style={[
          formStyles.dropdown,
          {
            borderColor: value ? colors.primary : colors.border,
            backgroundColor: disabled ? colors.backgroundElement + '80' : colors.backgroundElement,
          },
        ]}
      >
        <Text
          style={[
            formStyles.dropdownText,
            { color: value ? colors.text : colors.textSecondary },
          ]}
        >
          {value || placeholder}
        </Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.textSecondary}
        />
      </Pressable>
      {open && (
        <View
          style={[
            formStyles.dropdownList,
            { backgroundColor: colors.cardBg, borderColor: colors.border },
          ]}
        >
          {options.length > 5 && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
                backgroundColor: colors.backgroundElement,
                gap: 8,
              }}
            >
              <Ionicons name="search" size={16} color={colors.textSecondary} />
              <TextInput
                style={{ flex: 1, fontSize: 14, color: colors.text, paddingVertical: 4 }}
                placeholder="Search state..."
                placeholderTextColor={colors.textSecondary}
                value={filterText}
                onChangeText={setFilterText}
              />
              {filterText.length > 0 && (
                <Pressable onPress={() => setFilterText('')}>
                  <Ionicons name="close-circle" size={16} color={colors.textSecondary} />
                </Pressable>
              )}
            </View>
          )}

          <ScrollView
            style={{ maxHeight: 220 }}
            nestedScrollEnabled={true}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={true}
          >
            {filteredOptions.length === 0 ? (
              <View style={{ padding: 14, alignItems: 'center' }}>
                <Text style={{ fontSize: 14, color: colors.textSecondary }}>No matches found</Text>
              </View>
            ) : (
              filteredOptions.map((opt) => (
                <Pressable
                  key={opt}
                  onPress={() => {
                    onSelect(opt);
                    setOpen(false);
                    setFilterText('');
                  }}
                  style={({ pressed }) => [
                    formStyles.dropdownItem,
                    { borderBottomColor: colors.border },
                    pressed && { backgroundColor: colors.backgroundSelected },
                    value === opt && { backgroundColor: colors.primary + '18' },
                  ]}
                >
                  <Text
                    style={[
                      formStyles.dropdownItemText,
                      { color: value === opt ? colors.primary : colors.text },
                    ]}
                  >
                    {opt}
                  </Text>
                  {value === opt && (
                    <Ionicons name="checkmark" size={16} color={colors.primary} />
                  )}
                </Pressable>
              ))
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

// ── Text Field Component ──────────────────────────────────────────────────────
function TextField({
  label,
  value,
  onChange,
  placeholder,
  colors,
  keyboardType = 'default',
  maxLength,
  error,
  autoCapitalize,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  colors: ColorScheme;
  keyboardType?: any;
  maxLength?: number;
  error?: string;
  autoCapitalize?: any;
  autoComplete?: any;
}) {
  return (
    <View style={{ marginBottom: Spacing.three }}>
      <Text style={[formStyles.label, { color: colors.textSecondary }]}>{label}</Text>
      <TextInput
        style={[
          formStyles.input,
          {
            borderColor: error ? '#F44336' : colors.border,
            backgroundColor: colors.backgroundElement,
            color: colors.text,
          },
        ]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        keyboardType={keyboardType}
        maxLength={maxLength}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
      />
      {!!error && <Text style={formStyles.fieldError}>{error}</Text>}
    </View>
  );
}

const formStyles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', marginBottom: 8, letterSpacing: 0.3 },
  input: {
    height: 54,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
    fontWeight: '500',
  },
  dropdown: {
    height: 54,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: { fontSize: 16, fontWeight: '500' },
  dropdownList: {
    borderWidth: 1,
    borderRadius: 12,
    marginTop: 4,
    overflow: 'hidden',
    maxHeight: 220,
    zIndex: 999,
  },
  dropdownItem: {
    paddingVertical: 14,
    paddingHorizontal: Spacing.three,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownItemText: { fontSize: 15 },
  fieldError: { color: '#F44336', fontSize: 12, marginTop: 4 },
});

// ── Registration Screen ───────────────────────────────────────────────────────
export default function RegisterScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [step, setStep] = useState(1); // 1=Personal, 2=Location, 3=PIN
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isEmailTaken, setIsEmailTaken] = useState(false);

  // Step 1 — Personal
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');

  // Step 2 — Location
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [mandal, setMandal] = useState('');
  const [village, setVillage] = useState('');
  const [customVillage, setCustomVillage] = useState('');
  const [pincode, setPincode] = useState('');

  // Location dropdown data loaded from 676,891 location records
  const [statesList, setStatesList] = useState<string[]>([]);
  const [districtsList, setDistrictsList] = useState<string[]>([]);
  const [mandalsList, setMandalsList] = useState<string[]>([]);
  const [villagesList, setVillagesList] = useState<string[]>([]);
  const [loadingPincodeVillages, setLoadingPincodeVillages] = useState(false);


  useEffect(() => {
    locationService.getStates().then((res) => {
      if (res && res.length > 0) setStatesList(res);
      else setStatesList(ALL_INDIAN_STATES);
    });
  }, []);

  useEffect(() => {
    if (state) {
      locationService.getDistricts(state).then((res) => {
        if (res && res.length > 0) setDistrictsList(res);
        else {
          const stClean = state.trim().toLowerCase();
          const key = Object.keys(ALL_INDIAN_DISTRICTS).find(
            (k) => k.toLowerCase() === stClean || k.toLowerCase().includes(stClean) || stClean.includes(k.toLowerCase())
          );
          setDistrictsList(key ? ALL_INDIAN_DISTRICTS[key] : []);
        }
      });
    } else {
      setDistrictsList([]);
    }
  }, [state]);

  useEffect(() => {
    if (state && district) {
      locationService.getMandals(state, district).then((res) => {
        if (res && res.length > 0) setMandalsList(res);
        else setMandalsList([district]);
      });
    } else {
      setMandalsList([]);
    }
  }, [state, district]);

  // Fetch villages by Pincode when 6-digit PIN code is typed
  useEffect(() => {
    const cleanPin = pincode.replace(/\D/g, '').trim();
    const CUSTOM_OPT = 'Other / Enter Village Manually';

    if (cleanPin.length === 6) {
      setLoadingPincodeVillages(true);
      locationService.getVillagesByPincode(cleanPin, state, district).then((res) => {
        setLoadingPincodeVillages(false);
        const raw = res.villages && res.villages.length > 0 ? res.villages : [];
        const list = raw.includes(CUSTOM_OPT) ? raw : [...raw, CUSTOM_OPT];
        setVillagesList(list);

        if (raw.length === 0) {
          setVillage(CUSTOM_OPT);
        }

        if (res.mandal && !mandal) {
          setMandal(res.mandal);
        }
        if (res.district && !district) {
          setDistrict(res.district);
        }
        if (res.state && !state) {
          setState(res.state);
        }
      }).catch(() => {
        setLoadingPincodeVillages(false);
        setVillagesList([CUSTOM_OPT]);
        setVillage(CUSTOM_OPT);
      });
    } else if (state && district) {
      locationService.getVillages(state, district, mandal).then((res) => {
        const raw = res && res.length > 0 ? res : [];
        const list = raw.includes(CUSTOM_OPT) ? raw : [...raw, CUSTOM_OPT];
        setVillagesList(list);
      });
    } else {
      setVillagesList([CUSTOM_OPT]);
    }
  }, [pincode, state, district]);

  // Step 3 — PIN
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  const progressPct = step === 1 ? 33 : step === 2 ? 66 : 100;

  const isEmailValid = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

  const validateStep1 = () => {
    if (!fullName.trim()) { setError('Please enter your full name.'); return false; }
    if (!email.trim()) { setError('Please enter your email address.'); return false; }
    if (!isEmailValid(email)) { setError('Please enter a valid email address.'); return false; }
    return true;
  };

  const validateStep2 = () => {
    const selectedOrCustom = village || (customVillage.trim() ? 'Other / Enter Village Manually' : '');
    if (!state || !district || !selectedOrCustom) { setError('Please select State, District, PIN Code and Village.'); return false; }
    if ((selectedOrCustom.includes('Other') || !village) && !customVillage.trim()) {
      setError('Please enter your custom village / ward name.');
      return false;
    }
    const pinCheck = validatePincodeForState(pincode, state);
    if (!pinCheck.isValid) {
      setError(pinCheck.error || 'Please enter a valid 6-digit PIN code.');
      return false;
    }
    if (!mandal) {
      setMandal(district); // Fallback mandal to district name if unassigned
    }
    return true;
  };

  const validateStep3 = () => {
    if (pin.length !== 4) { setError('PIN must contain exactly 4 digits.'); return false; }
    if (pin !== confirmPin) { setError('PINs do not match. Please try again.'); return false; }
    return true;
  };

  const handleNext = async () => {
    setError('');
    setIsEmailTaken(false);

    if (step === 1) {
      if (!validateStep1()) return;
      setLoading(true);
      try {
        const checkPromise = authService.checkEmailExists(email.trim().toLowerCase());
        const timeoutPromise = new Promise<{ exists: boolean }>((resolve) =>
          setTimeout(() => resolve({ exists: false }), 1500)
        );
        const check = await Promise.race([checkPromise, timeoutPromise]);
        setLoading(false);
        if (check.exists) {
          setIsEmailTaken(true);
          setError('Email Already Registered\nAn account already exists with this email address. Please login instead.');
          return;
        }
      } catch (_) {
        setLoading(false);
      }
      setStep(2);
    } else if (step === 2) {
      if (!validateStep2()) return;
      setStep(3);
    } else {
      if (!validateStep3()) return;

      // Register user and send verification email
      setLoading(true);
      try {
        const effectiveVillage = village.includes('Other') ? customVillage.trim() : village;
        const res = await authService.registerWithEmail({
          full_name: fullName,
          email: email.trim().toLowerCase(),
          address_line: `${effectiveVillage}, ${mandal || district}`,
          state,
          district,
          mandal: mandal || district,
          village: effectiveVillage,
          pincode,
          preferred_language: 'en',
          pin,
        });

        setLoading(false);

        if (!res.success) {
          if (res.error === 'email_already_registered' || res.error === 'email-already-in-use') {
            setIsEmailTaken(true);
            setError('This email is already registered. Please login.');
          } else {
            setError(res.error || 'Registration failed. Please try again.');
          }
          return;
        }

        // Navigate to verification waiting screen
        router.replace({
          pathname: '/auth/verify',
          params: { email: email.trim().toLowerCase(), purpose: 'verification' },
        });

      } catch (err: any) {
        setLoading(false);
        setError('Registration failed. Please try again.');
      }
    }
  };


  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable onPress={() => (step > 1 ? setStep(step - 1) : router.canGoBack() ? router.back() : router.replace('/auth/login'))} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Create Account</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Progress Bar */}
        <View style={[styles.progressTrack, { backgroundColor: colors.backgroundElement }]}>
          <View
            style={[
              styles.progressFill,
              { backgroundColor: colors.primary, width: `${progressPct}%` },
            ]}
          />
        </View>
        <View style={styles.stepLabels}>
          <Text style={[styles.stepLabel, step >= 1 && { color: colors.primary }]}>Personal</Text>
          <Text style={[styles.stepLabel, step >= 2 && { color: colors.primary }]}>Location</Text>
          <Text style={[styles.stepLabel, step >= 3 && { color: colors.primary }]}>PIN</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── STEP 1: Personal Details ── */}
          {step === 1 && (
            <View>
              <Text style={[styles.stepTitle, { color: colors.text }]}>Personal Details</Text>
              <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
                Enter your name and email to get started.
              </Text>

              <TextField
                label="Full Name *"
                value={fullName}
                onChange={setFullName}
                placeholder="e.g. Ravi Kumar"
                colors={colors}
              />

              <TextField
                label="Email Address *"
                value={email}
                onChange={(v) => { setError(''); setEmail(v.trim()); }}
                placeholder="your@email.com"
                colors={colors}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
            </View>
          )}

          {/* ── STEP 2: Location Details ── */}
          {step === 2 && (
            <View>
              <Text style={[styles.stepTitle, { color: colors.text }]}>Address Details</Text>
              <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
                Enter your State, District and PIN code to find your village.
              </Text>

              <DropdownField
                label="State *"
                value={state}
                options={statesList}
                onSelect={(v) => { setState(v); setDistrict(''); setMandal(''); setVillage(''); setPincode(''); }}
                placeholder="Select State"
                colors={colors}
              />
              <DropdownField
                label="District *"
                value={district}
                options={districtsList}
                onSelect={(v) => { setDistrict(v); setMandal(''); setVillage(''); setPincode(''); }}
                placeholder={state ? 'Select District' : 'Select State first'}
                colors={colors}
                disabled={!state}
              />
              <TextField
                label="PIN Code *"
                value={pincode}
                onChange={(v) => {
                  const cleaned = v.replace(/\D/g, '').substring(0, 6);
                  setPincode(cleaned);
                  setVillage('');
                }}
                placeholder="e.g. 522509"
                colors={colors}
                keyboardType="number-pad"
                maxLength={6}
              />
              {loadingPincodeVillages ? (
                <View style={{ paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={{ fontSize: 13, color: colors.primary, fontWeight: '600' }}>Fetching villages under PIN code {pincode}...</Text>
                </View>
              ) : null}
              <DropdownField
                label="Village / Ward *"
                value={village}
                options={villagesList.length > 0 ? villagesList : ['Other / Enter Village Manually']}
                onSelect={(v) => {
                  setVillage(v);
                  if (!v.includes('Other')) setCustomVillage('');
                }}
                placeholder={
                  pincode.length === 6
                    ? 'Select Village under Pincode'
                    : 'Select Village or Enter Manually'
                }
                colors={colors}
                disabled={false}
              />

              <Pressable
                onPress={() => {
                  setVillage('Other / Enter Village Manually');
                }}
                style={{ marginTop: -8, marginBottom: 12 }}
              >
                <Text style={{ fontSize: 13, color: colors.primary, fontWeight: '600', textDecorationLine: 'underline' }}>
                  + Can't find your village? Click to type village name manually
                </Text>
              </Pressable>

              {(village.includes('Other') || village === 'Other / Enter Village Manually' || village === 'Other / Add Custom Village' || !village || villagesList.length === 1) && (
                <TextField
                  label="Enter Your Custom Village / Ward Name *"
                  value={customVillage}
                  onChange={(text) => {
                    setCustomVillage(text);
                    if (!village || !village.includes('Other')) {
                      setVillage('Other / Enter Village Manually');
                    }
                  }}
                  placeholder="Type your village or ward name"
                  colors={colors}
                />
              )}

              {mandalsList.length > 0 && (
                <DropdownField
                  label="Mandal / Taluk"
                  value={mandal}
                  options={mandalsList}
                  onSelect={(v) => setMandal(v)}
                  placeholder="Select Mandal (Optional / Auto-filled)"
                  colors={colors}
                />
              )}
            </View>
          )}


          {/* ── STEP 3: Create PIN ── */}
          {step === 3 && (
            <View>
              <Text style={[styles.stepTitle, { color: colors.text }]}>Create Your PIN</Text>
              <Text style={[styles.stepSubtitle, { color: colors.textSecondary }]}>
                Set a 4-digit PIN to login to your account.
              </Text>

              <View style={[styles.pinInfo, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '30' }]}>
                <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
                <Text style={[styles.pinInfoText, { color: colors.primary }]}>
                  Your PIN is stored securely as a hash and is never visible to anyone.
                </Text>
              </View>

              <PINBoxes
                label="Create 4-Digit PIN"
                value={pin}
                onChange={setPin}
                colors={colors}
                error={!!error && pin.length < 4}
              />
              <PINBoxes
                label="Confirm PIN"
                value={confirmPin}
                onChange={setConfirmPin}
                colors={colors}
                error={!!error && confirmPin.length > 0 && pin !== confirmPin}
              />
            </View>
          )}

          {/* Error */}
          {!!error && (
            <View style={[styles.errorBox, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
              <Ionicons name="alert-circle" size={18} color="#F44336" style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                {error.includes('\n') ? (
                  <>
                    <Text style={[styles.errorTitle, { color: '#991B1B' }]}>{error.split('\n')[0]}</Text>
                    <Text style={[styles.errorSub, { color: '#DC2626' }]}>{error.split('\n')[1]}</Text>
                  </>
                ) : (
                  <Text style={styles.errorText}>{error}</Text>
                )}
              </View>
            </View>
          )}

          {/* Go to Login Button if Email Already Exists */}
          {(isEmailTaken || error.includes('already registered')) && (
            <Pressable
              onPress={() => router.replace('/auth/login')}
              style={[styles.goLoginBtn, { backgroundColor: colors.primary + '15', borderColor: colors.primary }]}
            >
              <Ionicons name="log-in-outline" size={18} color={colors.primary} />
              <Text style={[styles.goLoginText, { color: colors.primary }]}>Go to Login</Text>
            </Pressable>
          )}

          {/* Next / Create Account Button */}
          <Pressable
            onPress={handleNext}
            disabled={loading}
            style={({ pressed }) => [
              styles.nextBtn,
              { backgroundColor: colors.primary, opacity: pressed || loading ? 0.85 : 1 },
            ]}
          >
            {loading ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <ActivityIndicator color="#fff" size="small" />
                <Text style={styles.nextBtnText}>
                  {step === 1 ? 'Checking email...' : 'Creating Account...'}
                </Text>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={styles.nextBtnText}>
                  {step < 3 ? 'NEXT' : 'CREATE ACCOUNT'}
                </Text>
                <Ionicons name={step < 3 ? 'arrow-forward' : 'checkmark-circle'} size={18} color="#fff" />
              </View>
            )}
          </Pressable>

          <View style={{ height: Spacing.five }} />
        </ScrollView>
      </KeyboardAvoidingView>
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
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  progressTrack: { height: 4, width: '100%' },
  progressFill: { height: 4, borderRadius: 2 },
  stepLabels: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 6,
    paddingHorizontal: Spacing.four,
  },
  stepLabel: { fontSize: 12, fontWeight: '700', color: '#999' },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.five,
  },
  stepTitle: { fontSize: 22, fontWeight: '900', marginBottom: 6 },
  stepSubtitle: { fontSize: 14, lineHeight: 20, marginBottom: Spacing.four },
  pinInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: Spacing.three,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: Spacing.four,
  },
  pinInfoText: { fontSize: 13, flex: 1, lineHeight: 18, fontWeight: '500' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: Spacing.three,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: Spacing.two,
  },
  errorText: { color: '#DC2626', fontSize: 13, flex: 1, lineHeight: 18 },
  errorTitle: { fontSize: 14, fontWeight: '800', marginBottom: 2 },
  errorSub: { fontSize: 13, lineHeight: 18 },
  goLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 12,
    marginBottom: Spacing.two,
  },
  goLoginText: { fontSize: 15, fontWeight: '800' },
  nextBtn: {
    height: 56,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.two,
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  nextBtnText: { color: '#fff', fontSize: 17, fontWeight: '800', letterSpacing: 1 },
});
