import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  useColorScheme,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Slot, useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { adminService, AdminUser } from '../../services/adminService';

export default function AdminLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);

  const isPublicAdminPage =
    pathname === '/admin/accept-invitation' ||
    pathname.endsWith('/admin/accept-invitation');

  useEffect(() => {
    adminService.getCurrentAdmin().then((res) => {
      setAdmin(res);
      setLoading(false);
      if (!res && !isPublicAdminPage) {
        // Redirect to unified login, not /admin/login
        router.replace('/login');
      }
    });
  }, [pathname]);

  const handleLogout = async () => {
    await adminService.logoutAdmin();
    setAdmin(null);
    router.replace('/admin/login');
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.textSecondary, marginTop: 12 }}>Securing Admin Session...</Text>
      </View>
    );
  }

  // Render standalone public admin pages (login, accept invitation) without admin layout frame
  if (isPublicAdminPage || !admin) {
    return <Slot />;
  }

  const getMenuItems = () => {
    // dbRole = raw DB value e.g. 'district_authority'
    // role = display label e.g. 'District Admin'
    // Always prefer dbRole for accurate menu selection
    const dbRole = ((admin as any)?.dbRole || '').toLowerCase();
    const role = (admin?.role || '').toLowerCase();

    // Determine effective role — dbRole is authoritative
    const isSuper    = dbRole === 'super_admin'        || role.includes('super');
    const isState    = dbRole === 'state_authority'    || role === 'state admin';
    const isDistrict = dbRole === 'district_authority' || role === 'district admin';
    const isMandal   = dbRole === 'mandal_authority'   || role === 'department officer';
    const isWorker   = dbRole === 'field_worker'       || role === 'verification officer';

    if (isSuper) {
      return [
        { label: 'Dashboard', icon: 'grid-sharp', route: '/admin' },
        { label: 'Admin Management', icon: 'shield-checkmark-sharp', route: '/admin/management' },
        { label: 'Officer Invitations', icon: 'mail-sharp', route: '/admin/invitations' },
        { label: 'All Complaints', icon: 'alert-circle-sharp', route: '/admin/issues' },
        { label: 'Officers Directory', icon: 'people-sharp', route: '/admin/officers' },
        { label: 'AI Review Queue', icon: 'eye-sharp', route: '/admin/verification' },
        { label: 'SLA Escalation Center', icon: 'time-sharp', route: '/admin/escalation' },
        { label: 'Geographic Map', icon: 'map-sharp', route: '/admin/map' },
        { label: 'Reports & Analytics', icon: 'bar-chart-sharp', route: '/admin/reports' },
        { label: 'Profile & Audit Logs', icon: 'document-text-sharp', route: '/admin/profile' },
      ];
    } else if (isState) {
      return [
        { label: 'State Dashboard', icon: 'grid-sharp', route: '/admin' },
        { label: 'Districts Overview', icon: 'business-sharp', route: '/admin/officers' },
        { label: 'State Complaints', icon: 'alert-circle-sharp', route: '/admin/issues' },
        { label: 'Add Authorities', icon: 'person-add-sharp', route: '/admin/management' },
        { label: 'Issue Invitations', icon: 'mail-sharp', route: '/admin/invitations' },
        { label: 'Escalations', icon: 'time-sharp', route: '/admin/escalation' },
        { label: 'State Map', icon: 'map-sharp', route: '/admin/map' },
        { label: 'Reports & Analytics', icon: 'bar-chart-sharp', route: '/admin/reports' },
        { label: 'Profile', icon: 'document-text-sharp', route: '/admin/profile' },
      ];
    } else if (isDistrict) {
      return [
        { label: 'District Dashboard', icon: 'grid-sharp', route: '/admin' },
        { label: 'Mandals Overview', icon: 'location-sharp', route: '/admin/officers' },
        { label: 'District Complaints', icon: 'alert-circle-sharp', route: '/admin/issues' },
        { label: 'Add Authorities', icon: 'person-add-sharp', route: '/admin/management' },
        { label: 'Issue Invitations', icon: 'mail-sharp', route: '/admin/invitations' },
        { label: 'Escalations', icon: 'time-sharp', route: '/admin/escalation' },
        { label: 'District Map', icon: 'map-sharp', route: '/admin/map' },
        { label: 'Reports & Analytics', icon: 'bar-chart-sharp', route: '/admin/reports' },
        { label: 'Profile', icon: 'document-text-sharp', route: '/admin/profile' },
      ];
    } else if (isMandal) {
      return [
        { label: 'Mandal Dashboard', icon: 'grid-sharp', route: '/admin' },
        { label: 'Mandal Complaints', icon: 'alert-circle-sharp', route: '/admin/issues' },
        { label: 'Local Officers', icon: 'people-sharp', route: '/admin/officers' },
        { label: 'Add Field Workers', icon: 'person-add-sharp', route: '/admin/management' },
        { label: 'Issue Invitations', icon: 'mail-sharp', route: '/admin/invitations' },
        { label: 'Verification Queue', icon: 'shield-checkmark-sharp', route: '/admin/verification' },
        { label: 'Escalations', icon: 'time-sharp', route: '/admin/escalation' },
        { label: 'Mandal Map', icon: 'map-sharp', route: '/admin/map' },
        { label: 'Reports & Analytics', icon: 'bar-chart-sharp', route: '/admin/reports' },
        { label: 'Profile', icon: 'document-text-sharp', route: '/admin/profile' },
      ];
    } else if (isWorker) {
      return [
        { label: 'Dashboard', icon: 'grid-sharp', route: '/admin' },
        { label: 'Assigned Complaints', icon: 'clipboard-sharp', route: '/admin/issues' },
        { label: 'Work Updates', icon: 'create-sharp', route: '/admin/verification' },
        { label: 'Location Map', icon: 'map-sharp', route: '/admin/map' },
        { label: 'My Profile', icon: 'person-sharp', route: '/admin/profile' },
      ];
    } else {
      // Fallback for any unknown role
      return [
        { label: 'Dashboard', icon: 'grid-sharp', route: '/admin' },
        { label: 'Profile', icon: 'document-text-sharp', route: '/admin/profile' },
      ];
    }
  };

  const menuItems = getMenuItems();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── TOP HEADER BAR ── */}
      <View style={[styles.header, { backgroundColor: colors.cardBg, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <Pressable onPress={() => setCollapsed(!collapsed)} style={styles.toggleBtn}>
            <Ionicons name={collapsed ? 'menu-sharp' : 'close-sharp'} size={22} color={colors.text} />
          </Pressable>
          <View style={styles.badgeGov}>
            <Text style={styles.badgeGovText}>GOVT OF INDIA CIVIC PORTAL</Text>
          </View>
          <Text style={[styles.headerTitle, { color: colors.text }]}>GrammApp Admin Portal</Text>
        </View>

        <View style={styles.headerRight}>
          <View style={[styles.roleChip, { backgroundColor: colors.primary + '18' }]}>
            <Ionicons name="shield-checkmark" size={14} color={colors.primary} />
            <Text style={[styles.roleChipText, { color: colors.primary }]}>{admin.role}</Text>
          </View>
          <View style={styles.adminUserMeta}>
            <Text style={[styles.adminName, { color: colors.text }]}>{admin.fullName}</Text>
            <Text style={[styles.adminEmail, { color: colors.textSecondary }]}>{admin.district || 'All Districts'}</Text>
          </View>
          <Pressable onPress={handleLogout} style={[styles.logoutBtn, { backgroundColor: '#EF4444' }]}>
            <Ionicons name="log-out-outline" size={16} color="#FFF" />
            <Text style={styles.logoutBtnText}>Logout</Text>
          </Pressable>
        </View>
      </View>

      {/* ── MAIN BODY WITH SIDEBAR ── */}
      <View style={styles.mainBody}>
        {/* SIDEBAR */}
        <View
          style={[
            styles.sidebar,
            { backgroundColor: colors.cardBg, borderRightColor: colors.border },
            collapsed && { width: 70 },
          ]}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            {menuItems.map((item) => {
              const isActive = pathname === item.route || (item.route !== '/admin' && pathname.startsWith(item.route));
              return (
                <Pressable
                  key={item.route}
                  onPress={() => router.push(item.route as any)}
                  style={[
                    styles.menuItem,
                    isActive && { backgroundColor: colors.primary + '20', borderLeftColor: colors.primary },
                  ]}
                >
                  <Ionicons
                    name={item.icon as any}
                    size={20}
                    color={isActive ? colors.primary : colors.textSecondary}
                  />
                  {!collapsed && (
                    <Text
                      style={[
                        styles.menuLabel,
                        { color: isActive ? colors.primary : colors.text },
                        isActive && { fontWeight: '700' },
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          {!collapsed && (
            <View style={[styles.sidebarFooter, { borderTopColor: colors.border }]}>
              <Pressable onPress={() => router.replace('/(tabs)/home')} style={styles.citizenLinkBtn}>
                <Ionicons name="open-outline" size={14} color={colors.textSecondary} />
                <Text style={[styles.citizenLinkText, { color: colors.textSecondary }]}>Switch to Citizen App</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* CONTENT AREA */}
        <View style={styles.contentArea}>
          <Slot />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    height: 64,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 10,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  toggleBtn: { padding: 6, borderRadius: 6 },
  badgeGov: {
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  badgeGovText: { color: '#FFF', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  roleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  roleChipText: { fontSize: 12, fontWeight: '700' },
  adminUserMeta: { alignItems: 'flex-end' },
  adminName: { fontSize: 13, fontWeight: '700' },
  adminEmail: { fontSize: 11 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  logoutBtnText: { color: '#FFF', fontSize: 12, fontWeight: '700' },

  mainBody: { flex: 1, flexDirection: 'row' },
  sidebar: { width: 230, borderRightWidth: 1, paddingVertical: 10 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
  },
  menuLabel: { fontSize: 13, fontWeight: '500' },
  sidebarFooter: { padding: 16, borderTopWidth: 1 },
  citizenLinkBtn: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  citizenLinkText: { fontSize: 12 },
  contentArea: { flex: 1, padding: 20 },
});
