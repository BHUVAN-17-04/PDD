import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  useColorScheme,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { adminService, AdminUser, AuditLog } from '../../services/adminService';

export default function AdminProfileLogsScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfileAndLogs();
  }, []);

  const loadProfileAndLogs = async () => {
    setLoading(true);
    const current = await adminService.getCurrentAdmin();
    const l = await adminService.getAuditLogs();
    setAdmin(current);
    setLogs(l);
    setLoading(false);
  };

  const handleLogout = async () => {
    await adminService.logoutAdmin();
    router.replace('/admin/login');
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.textSecondary, marginTop: 10 }}>Loading Admin Security Profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      {/* Top Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Admin Profile & Security Logs</Text>
          <Text style={[styles.subTitle, { color: colors.textSecondary }]}>
            Administrator identity verification, role permissions, and immutable audit logs
          </Text>
        </View>

        <Pressable onPress={handleLogout} style={[styles.logoutBtn, { backgroundColor: '#EF4444' }]}>
          <Ionicons name="log-out-outline" size={16} color="#FFF" />
          <Text style={styles.logoutBtnText}>Logout Session</Text>
        </Pressable>
      </View>

      {/* ADMIN PROFILE CARD */}
      <View style={[styles.profileCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        <View style={styles.profileTop}>
          <View style={[styles.avatarCircle, { backgroundColor: colors.primary + '18' }]}>
            <Ionicons name="shield-checkmark-sharp" size={32} color={colors.primary} />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={[styles.adminName, { color: colors.text }]}>{admin?.fullName}</Text>
            <Text style={[styles.adminEmail, { color: colors.textSecondary }]}>{admin?.email}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>{admin?.role}</Text>
            </View>
          </View>
        </View>

        <View style={[styles.metaGrid, { backgroundColor: colors.background }]}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>DEPARTMENT</Text>
            <Text style={[styles.metaVal, { color: colors.text }]}>{admin?.department || 'District Administration'}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>JURISDICTION</Text>
            <Text style={[styles.metaVal, { color: colors.text }]}>
              {admin?.district}, {admin?.state}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>CONTACT PHONE</Text>
            <Text style={[styles.metaVal, { color: colors.text }]}>{admin?.phone || '+91 98765 43210'}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>ACCOUNT STATUS</Text>
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#10B981' }}>🟢 Active & Authorized</Text>
          </View>
        </View>
      </View>

      {/* AUDIT LOGS TABLE */}
      <View style={[styles.logsCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        <View style={[styles.logsHeader, { borderBottomColor: colors.border }]}>
          <Text style={[styles.logsTitle, { color: colors.text }]}>System Security & Action Audit Logs</Text>
          <Text style={[styles.logsSub, { color: colors.textSecondary }]}>Showing last {logs.length} logged administrator actions</Text>
        </View>

        {logs.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={{ color: colors.textSecondary }}>No audit logs recorded yet.</Text>
          </View>
        ) : (
          logs.map((log) => (
            <View key={log.id} style={[styles.logRow, { borderBottomColor: colors.border }]}>
              <View style={styles.logLeft}>
                <Ionicons name="time-outline" size={16} color={colors.primary} />
                <View>
                  <Text style={[styles.logAction, { color: colors.text }]}>{log.action}</Text>
                  <Text style={[styles.logDetails, { color: colors.textSecondary }]}>{log.details}</Text>
                </View>
              </View>

              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                  {new Date(log.timestamp).toLocaleString()}
                </Text>
                <Text style={{ fontSize: 10, color: colors.primary, marginTop: 2 }}>{log.adminEmail}</Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '800' },
  subTitle: { fontSize: 12, marginTop: 2 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
  logoutBtnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },

  profileCard: { borderWidth: 1, borderRadius: 14, padding: 20 },
  profileTop: { flexDirection: 'row', gap: 14, alignItems: 'center', marginBottom: 16 },
  avatarCircle: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
  adminName: { fontSize: 18, fontWeight: '800' },
  adminEmail: { fontSize: 13, marginTop: 2 },
  roleBadge: { backgroundColor: '#1E3A8A', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4, alignSelf: 'flex-start', marginTop: 6 },
  roleBadgeText: { color: '#FFF', fontSize: 11, fontWeight: '800' },

  metaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, padding: 14, borderRadius: 10 },
  metaItem: { flex: 1, minWidth: 180 },
  metaLabel: { fontSize: 10, fontWeight: '800', color: '#6B7280', marginBottom: 2 },
  metaVal: { fontSize: 13, fontWeight: '700' },

  logsCard: { borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  logsHeader: { padding: 16, borderBottomWidth: 1 },
  logsTitle: { fontSize: 16, fontWeight: '800' },
  logsSub: { fontSize: 12, marginTop: 2 },
  emptyBox: { padding: 30, alignItems: 'center' },
  logRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderBottomWidth: 1 },
  logLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  logAction: { fontSize: 13, fontWeight: '700' },
  logDetails: { fontSize: 12, marginTop: 1 },
});
