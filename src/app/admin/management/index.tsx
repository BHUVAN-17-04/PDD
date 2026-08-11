import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
  useColorScheme,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/theme';
import { adminService, AdminUser } from '../../../services/adminService';

export default function AdminManagementScreen() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    setLoading(true);
    try {
      const current = await adminService.getCurrentAdmin();
      const mockList: AdminUser[] = [
        current || {
          uid: 'super_01',
          fullName: 'District Collector Admin',
          email: 'admin@grammapp.gov.in',
          role: 'Super Admin',
          department: 'Panchayat Raj & Rural Development',
          state: 'Andhra Pradesh',
          district: 'Guntur',
          active: true,
          createdAt: new Date().toISOString(),
        },
        {
          uid: 'admin_02',
          fullName: 'S. Ramanjaneyulu',
          email: 'ramanjaneyulu.state@grammapp.gov.in',
          role: 'State Admin',
          department: 'Panchayat Raj Department',
          state: 'Andhra Pradesh',
          district: 'All Districts',
          mandal: 'All Mandals',
          active: true,
          createdAt: '2026-07-01T10:00:00Z',
        },
        {
          uid: 'admin_03',
          fullName: 'K. Lakshmi Narayana',
          email: 'lakshminarayana.guntur@grammapp.gov.in',
          role: 'District Admin',
          department: 'Revenue & Collectorate',
          state: 'Andhra Pradesh',
          district: 'Guntur',
          mandal: 'All Mandals',
          active: true,
          createdAt: '2026-07-15T14:30:00Z',
        },
        {
          uid: 'admin_04',
          fullName: 'P. Subba Rao',
          email: 'subbarao.medikonduru@grammapp.gov.in',
          role: 'Mandal Admin',
          department: 'Mandal Parishad Office',
          state: 'Andhra Pradesh',
          district: 'Guntur',
          mandal: 'Medikonduru',
          active: true,
          createdAt: '2026-08-01T09:15:00Z',
        },
      ];
      setAdmins(mockList);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = (uid: string) => {
    setAdmins((prev) =>
      prev.map((a) => (a.uid === uid ? { ...a, active: !a.active } : a))
    );
  };

  const filteredAdmins = admins.filter(
    (a) =>
      a.fullName.toLowerCase().includes(search.toLowerCase()) ||
      a.email.toLowerCase().includes(search.toLowerCase()) ||
      a.role.toLowerCase().includes(search.toLowerCase()) ||
      (a.district || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.pageTitle, { color: colors.text }]}>Admin Users Directory & Authorization</Text>
          <Text style={[styles.pageSub, { color: colors.textSecondary }]}>
            Super Admin Control • Manage active government administrators, role assignments & geographic jurisdiction.
          </Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Filter by admin name, email, role, or district..."
          placeholderTextColor={colors.textSecondary}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Data Table */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          <View style={[styles.tableCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            {/* Header */}
            <View style={[styles.tr, styles.thRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.th, { flex: 2, color: colors.textSecondary }]}>ADMINISTRATOR</Text>
              <Text style={[styles.th, { flex: 1.5, color: colors.textSecondary }]}>ROLE</Text>
              <Text style={[styles.th, { flex: 2, color: colors.textSecondary }]}>JURISDICTION SCOPE</Text>
              <Text style={[styles.th, { flex: 1.5, color: colors.textSecondary }]}>DEPARTMENT</Text>
              <Text style={[styles.th, { flex: 1, color: colors.textSecondary }]}>STATUS</Text>
              <Text style={[styles.th, { flex: 1.5, textAlign: 'right', color: colors.textSecondary }]}>ACTIONS</Text>
            </View>

            {/* Rows */}
            {filteredAdmins.map((adm) => (
              <View key={adm.uid} style={[styles.tr, { borderBottomColor: colors.border }]}>
                <View style={{ flex: 2 }}>
                  <Text style={[styles.tdMain, { color: colors.text }]}>{adm.fullName}</Text>
                  <Text style={[styles.tdSub, { color: colors.textSecondary }]}>{adm.email}</Text>
                </View>

                <View style={{ flex: 1.5 }}>
                  <View style={[styles.roleBadge, { backgroundColor: colors.primary + '18' }]}>
                    <Ionicons name="shield-checkmark-sharp" size={12} color={colors.primary} />
                    <Text style={[styles.roleBadgeText, { color: colors.primary }]}>{adm.role}</Text>
                  </View>
                </View>

                <View style={{ flex: 2 }}>
                  <Text style={[styles.tdMain, { color: colors.text }]}>{adm.district || 'State-wide'}</Text>
                  <Text style={[styles.tdSub, { color: colors.textSecondary }]}>
                    {adm.mandal ? `Mandal: ${adm.mandal}` : adm.state || 'All India'}
                  </Text>
                </View>

                <View style={{ flex: 1.5 }}>
                  <Text style={[styles.tdSub, { color: colors.text }]}>{adm.department || 'General Admin'}</Text>
                </View>

                <View style={{ flex: 1 }}>
                  <View style={[styles.statusTag, { backgroundColor: adm.active ? '#D1FAE5' : '#FEE2E2' }]}>
                    <Text style={[styles.statusTagText, { color: adm.active ? '#10B981' : '#EF4444' }]}>
                      {adm.active ? 'ACTIVE' : 'DEACTIVATED'}
                    </Text>
                  </View>
                </View>

                <View style={{ flex: 1.5, flexDirection: 'row', justifyContent: 'flex-end', gap: 6 }}>
                  <Pressable
                    onPress={() => toggleStatus(adm.uid)}
                    style={[styles.toggleBtn, { backgroundColor: adm.active ? '#EF4444' : '#10B981' }]}
                  >
                    <Text style={styles.toggleBtnText}>{adm.active ? 'Deactivate' : 'Activate'}</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRow: { marginBottom: 16 },
  pageTitle: { fontSize: 20, fontWeight: '800' },
  pageSub: { fontSize: 13, marginTop: 2 },
  searchBox: { flexDirection: 'row', alignItems: 'center', height: 44, borderRadius: 8, borderWidth: 1, paddingHorizontal: 12, marginBottom: 16 },
  searchInput: { flex: 1, paddingHorizontal: 8, fontSize: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  tableCard: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  tr: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  thRow: { backgroundColor: 'rgba(0,0,0,0.02)' },
  th: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  tdMain: { fontSize: 13, fontWeight: '700' },
  tdSub: { fontSize: 11, marginTop: 2 },
  roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, alignSelf: 'flex-start' },
  roleBadgeText: { fontSize: 11, fontWeight: '800' },
  statusTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start' },
  statusTagText: { fontSize: 10, fontWeight: '900', letterSpacing: 0.4 },
  toggleBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  toggleBtnText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
});
