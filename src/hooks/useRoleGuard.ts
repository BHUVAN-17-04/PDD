import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useApp } from '../contexts/AppContext';

export type AppRole =
  | 'citizen'
  | 'super_admin'
  | 'state_authority'
  | 'district_authority'
  | 'mandal_authority'
  | 'field_worker';

/**
 * useRoleGuard — protects admin routes by checking the user's DB role.
 *
 * Usage:
 *   useRoleGuard(['super_admin', 'state_authority']);
 *
 * If the user does not have one of the allowed roles, they are redirected
 * to their appropriate dashboard.
 *
 * Never compare email strings — role comes from the authenticated DB profile.
 */
export function useRoleGuard(allowedRoles: AppRole[]) {
  const { profile, isLoading } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const role = ((profile as any)?.role || 'citizen') as AppRole;
    const accountType = (profile as any)?.account_type || 'citizen';

    // Not logged in at all
    if (!profile) {
      router.replace('/login');
      return;
    }

    // Check if role is allowed
    if (!allowedRoles.includes(role)) {
      // Redirect to appropriate dashboard
      if (accountType === 'citizen' || role === 'citizen') {
        router.replace('/(tabs)/home');
      } else {
        // Admin/worker — redirect to their admin dashboard
        router.replace('/admin');
      }
    }
  }, [isLoading, profile]);

  const role = ((profile as any)?.role || 'citizen') as AppRole;
  const isAllowed = allowedRoles.includes(role);

  return {
    role,
    isAllowed,
    isSuperAdmin: role === 'super_admin',
    isStateAuthority: role === 'state_authority',
    isDistrictAuthority: role === 'district_authority',
    isMandalAuthority: role === 'mandal_authority',
    isFieldWorker: role === 'field_worker',
    isCitizen: role === 'citizen',
    /** Jurisdiction helpers */
    jurisdiction: {
      state: (profile as any)?.state || null,
      district: (profile as any)?.district || null,
      mandal: (profile as any)?.mandal || null,
      village: (profile as any)?.village || null,
    },
  };
}

/**
 * Returns which roles the current user can CREATE (hierarchy enforcement)
 */
export function getCreatableRoles(currentRole: AppRole): AppRole[] {
  switch (currentRole) {
    case 'super_admin':
      return ['state_authority', 'district_authority', 'mandal_authority', 'field_worker'];
    case 'state_authority':
      return ['district_authority', 'mandal_authority', 'field_worker'];
    case 'district_authority':
      return ['mandal_authority', 'field_worker'];
    case 'mandal_authority':
      return ['field_worker'];
    default:
      return []; // field_worker and citizen cannot create users
  }
}

/**
 * Returns the display label for a role
 */
export function getRoleLabel(role: AppRole): string {
  const labels: Record<AppRole, string> = {
    citizen: 'Citizen',
    super_admin: 'Super Administrator',
    state_authority: 'State Authority',
    district_authority: 'District Authority',
    mandal_authority: 'Mandal Authority',
    field_worker: 'Field Worker',
  };
  return labels[role] || role;
}

/**
 * Returns dashboard title based on role
 */
export function getDashboardTitle(role: AppRole): string {
  const titles: Record<AppRole, string> = {
    citizen: 'Home',
    super_admin: 'National Civic Command Center',
    state_authority: 'State Civic Command Center',
    district_authority: 'District Civic Command Center',
    mandal_authority: 'Mandal Civic Command Center',
    field_worker: 'Field Worker Dashboard',
  };
  return titles[role] || 'Dashboard';
}
