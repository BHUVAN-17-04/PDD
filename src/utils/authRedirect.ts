/**
 * authRedirect.ts
 * Central routing utility — THE SINGLE SOURCE OF TRUTH for post-login navigation.
 * Never call router.replace("/(tabs)/home") directly anywhere else.
 */

import { supabase } from '../services/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type AppRole =
  | 'citizen'
  | 'super_admin'
  | 'state_authority'
  | 'district_authority'
  | 'mandal_authority'
  | 'field_worker';

export type AccountType = 'citizen' | 'admin' | 'field_worker';

export interface AuthUserProfile {
  id: string;
  full_name: string;
  email: string;
  account_type: AccountType;
  role: AppRole;
  state: string;
  district: string;
  mandal: string;
  village: string;
  is_active: boolean;
  preferred_language?: string;
}

/**
 * Fetches the authenticated user's profile from Supabase by email.
 * This app uses email+PIN auth (not Supabase Auth), so we look up by email.
 * Returns null if profile not found or session missing.
 */
export async function getCurrentUserProfile(): Promise<AuthUserProfile | null> {
  try {
    // Get email from unified session
    const sessionStr = await AsyncStorage.getItem('grammapp_user_session');
    const profileStr = await AsyncStorage.getItem('grammapp_user_profile');

    if (!sessionStr && !profileStr) return null;

    const session = sessionStr ? JSON.parse(sessionStr) : {};
    const localProfile = profileStr ? JSON.parse(profileStr) : {};

    const email = session.email || localProfile.email;
    if (!email) return null;

    // ── Live Supabase lookup (authoritative for role) ────────────────────────
    const { data: dbProfile, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, account_type, role, state, district, mandal, village, is_active, preferred_language')
      .eq('email', email.trim().toLowerCase())
      .maybeSingle();

    if (error || !dbProfile) {
      // Fallback to local cache — may have stale role
      const fallback: AuthUserProfile = {
        id: localProfile.id || session.uid || '',
        full_name: localProfile.full_name || '',
        email: email,
        account_type: (localProfile.account_type || 'citizen') as AccountType,
        role: (localProfile.role || 'citizen') as AppRole,
        state: localProfile.state || '',
        district: localProfile.district || '',
        mandal: localProfile.mandal || '',
        village: localProfile.village || '',
        is_active: localProfile.is_active !== false,
        preferred_language: localProfile.preferred_language || 'en',
      };
      return fallback;
    }

    const profile: AuthUserProfile = {
      id: dbProfile.id,
      full_name: dbProfile.full_name || '',
      email: dbProfile.email || email,
      account_type: (dbProfile.account_type || 'citizen') as AccountType,
      role: (dbProfile.role || 'citizen') as AppRole,
      state: dbProfile.state || '',
      district: dbProfile.district || '',
      mandal: dbProfile.mandal || '',
      village: dbProfile.village || '',
      is_active: dbProfile.is_active !== false,
      preferred_language: dbProfile.preferred_language || 'en',
    };

    // Update local cache with fresh role
    await AsyncStorage.setItem('grammapp_user_profile', JSON.stringify({
      ...localProfile,
      ...profile,
    }));

    return profile;
  } catch (err) {
    console.warn('[authRedirect] getCurrentUserProfile error:', err);
    return null;
  }
}

/**
 * THE CENTRAL ROUTING FUNCTION.
 * Given a profile, returns the correct dashboard route.
 * Never hardcodes email addresses.
 */
export function getDashboardRoute(profile: AuthUserProfile | null): string {
  if (!profile) return '/login';
  if (!profile.is_active) return '/login';

  if (profile.account_type === 'citizen' || profile.role === 'citizen') {
    return '/(tabs)/home';
  }

  // All authority and field_worker roles → admin portal
  // The admin portal then renders the correct role-based dashboard
  switch (profile.role) {
    case 'super_admin':
    case 'state_authority':
    case 'district_authority':
    case 'mandal_authority':
    case 'field_worker':
      return '/admin';
    default:
      return '/login';
  }
}

/**
 * Development-only role logger.
 * Prints authenticated user info to console in __DEV__ mode.
 */
export function logAuthenticatedUser(profile: AuthUserProfile, redirect: string) {
  if (!__DEV__) return;
  console.log([
    '',
    '════════════════════════════════════════',
    '  GRAMMAPP — AUTHENTICATED USER',
    '════════════════════════════════════════',
    `  EMAIL:        ${profile.email}`,
    `  ACCOUNT TYPE: ${profile.account_type}`,
    `  ROLE:         ${profile.role}`,
    `  STATE:        ${profile.state || 'ALL'}`,
    `  DISTRICT:     ${profile.district || 'ALL'}`,
    `  MANDAL:       ${profile.mandal || 'ALL'}`,
    `  IS ACTIVE:    ${profile.is_active}`,
    `  REDIRECT:     ${redirect}`,
    '════════════════════════════════════════',
    '',
  ].join('\n'));
}

/**
 * Dashboard title per role.
 */
export function getDashboardTitle(role: AppRole): string {
  const titles: Record<AppRole, string> = {
    citizen:             'Home',
    super_admin:         'National Civic Command Center',
    state_authority:     'State Civic Command Center',
    district_authority:  'District Civic Command Center',
    mandal_authority:    'Mandal Civic Command Center',
    field_worker:        'Field Worker Dashboard',
  };
  return titles[role] || 'Dashboard';
}
