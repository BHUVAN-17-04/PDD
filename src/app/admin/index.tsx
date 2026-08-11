import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  useColorScheme,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { adminService } from '../../services/adminService';
import { Complaint, complaintService } from '../../services/complaintService';

export default function AdminDashboardScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [metrics, setMetrics] = useState<any>(null);
  const [recentComplaints, setRecentComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    const m = await adminService.getDashboardMetrics();
    const all = await complaintService.getAllComplaints();
    setMetrics(m);
    setRecentComplaints(all.slice(0, 5));
    setLoading(false);
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.textSecondary, marginTop: 10 }}>Loading Admin Metrics...</Text>
      </View>
    );
  }

  const statCards = [
    { title: 'Total Issues', count: metrics.total, icon: 'documents-sharp', color: '#2563EB', bg: '#EFF6FF' },
    { title: 'Pending Action', count: metrics.pending, icon: 'time-sharp', color: '#F59E0B', bg: '#FEF3C7' },
    { title: 'Verified / Queue', count: metrics.verified, icon: 'shield-checkmark-sharp', color: '#8B5CF6', bg: '#F3E8FF' },
    { title: 'Assigned / In Progress', count: metrics.assigned + metrics.inProgress, icon: 'construct-sharp', color: '#3B82F6', bg: '#DBEAFE' },
    { title: 'Resolved & Closed', count: metrics.resolved + metrics.closed, icon: 'checkmark-circle-sharp', color: '#10B981', bg: '#D1FAE5' },
    { title: 'Critical Overdue', count: metrics.critical, icon: 'warning-sharp', color: '#EF4444', bg: '#FEE2E2' },
    { title: 'Active Officers', count: metrics.activeOfficers, icon: 'people-sharp', color: '#06B6D4', bg: '#CFFAFE' },
    { title: 'Active Villages', count: metrics.activeVillages, icon: 'home-sharp', color: '#6366F1', bg: '#E0E7FF' },
  ];

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      {/* Top Banner */}
      <View style={styles.topRow}>
        <View>
          <Text style={[styles.heading, { color: colors.text }]}>District Civic Command Center</Text>
          <Text style={[styles.subheading, { color: colors.textSecondary }]}>
            Real-time public infrastructure monitoring, officer dispatch, and AI issue classification
          </Text>
        </View>
        <Pressable onPress={loadDashboard} style={[styles.refreshBtn, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Ionicons name="refresh-sharp" size={16} color={colors.text} />
          <Text style={[styles.refreshText, { color: colors.text }]}>Refresh Data</Text>
        </Pressable>
      </View>

      {/* STAT CARDS GRID */}
      <View style={styles.statsGrid}>
        {statCards.map((card, idx) => (
          <View
            key={idx}
            style={[
              styles.statCard,
              { backgroundColor: colors.cardBg, borderColor: colors.border },
            ]}
          >
            <View style={[styles.iconBox, { backgroundColor: card.bg }]}>
              <Ionicons name={card.icon as any} size={22} color={card.color} />
            </View>
            <View style={styles.statMeta}>
              <Text style={[styles.statCount, { color: colors.text }]}>{card.count}</Text>
              <Text style={[styles.statTitle, { color: colors.textSecondary }]}>{card.title}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* QUICK ACTIONS BAR */}
      <View style={styles.quickActionsRow}>
        <Pressable onPress={() => router.push('/admin/issues' as any)} style={[styles.quickActionCard, { backgroundColor: '#2563EB' }]}>
          <Ionicons name="list-sharp" size={24} color="#FFF" />
          <Text style={styles.quickActionTitle}>Issue Table</Text>
          <Text style={styles.quickActionSub}>Manage & assign cases</Text>
        </Pressable>

        <Pressable onPress={() => router.push('/admin/map' as any)} style={[styles.quickActionCard, { backgroundColor: '#8B5CF6' }]}>
          <Ionicons name="map-sharp" size={24} color="#FFF" />
          <Text style={styles.quickActionTitle}>GIS Map</Text>
          <Text style={styles.quickActionSub}>Visual issue clusters</Text>
        </Pressable>

        <Pressable onPress={() => router.push('/admin/officers' as any)} style={[styles.quickActionCard, { backgroundColor: '#059669' }]}>
          <Ionicons name="person-add-sharp" size={24} color="#FFF" />
          <Text style={styles.quickActionTitle}>Officers Roster</Text>
          <Text style={styles.quickActionSub}>Manage departments</Text>
        </Pressable>

        <Pressable onPress={() => router.push('/admin/escalation' as any)} style={[styles.quickActionCard, { backgroundColor: '#DC2626' }]}>
          <Ionicons name="flame-sharp" size={24} color="#FFF" />
          <Text style={styles.quickActionTitle}>SLA Overdue</Text>
          <Text style={styles.quickActionSub}>Escalate critical cases</Text>
        </Pressable>
      </View>

      {/* RECENT COMPLAINTS DATA TABLE */}
      <View style={[styles.tableContainer, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        <View style={[styles.tableHeader, { borderBottomColor: colors.border }]}>
          <View>
            <Text style={[styles.tableTitle, { color: colors.text }]}>Recent Civic Issue Reports</Text>
            <Text style={[styles.tableSub, { color: colors.textSecondary }]}>Latest complaints submitted by residents</Text>
          </View>
          <Pressable onPress={() => router.push('/admin/issues' as any)} style={styles.viewAllBtn}>
            <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>View All Issues →</Text>
          </Pressable>
        </View>

        {recentComplaints.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={{ color: colors.textSecondary }}>No complaints logged yet.</Text>
          </View>
        ) : (
          recentComplaints.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => router.push(`/admin/issues/${item.id}` as any)}
              style={[styles.tableRow, { borderBottomColor: colors.border }]}
            >
              <View style={{ flex: 2 }}>
                <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                  {item.village}, {item.mandal} • Ref: {item.ref_number}
                </Text>
              </View>

              <View style={{ flex: 1 }}>
                <View
                  style={[
                    styles.severityBadge,
                    {
                      backgroundColor:
                        item.severity === 'Critical'
                          ? '#FEE2E2'
                          : item.severity === 'High'
                          ? '#FFEDD5'
                          : '#E0E7FF',
                    },
                  ]}
                >
                  <Text
                    style={{
                      color:
                        item.severity === 'Critical'
                          ? '#DC2626'
                          : item.severity === 'High'
                          ? '#D97706'
                          : '#4338CA',
                      fontSize: 11,
                      fontWeight: '700',
                    }}
                  >
                    {item.severity || 'Medium'}
                  </Text>
                </View>
              </View>

              <View style={{ flex: 1 }}>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        item.status === 'Resolved' || item.status === 'Closed'
                          ? '#D1FAE5'
                          : item.status === 'In Progress' || item.status === 'Assigned'
                          ? '#DBEAFE'
                          : '#FEF3C7',
                    },
                  ]}
                >
                  <Text
                    style={{
                      color:
                        item.status === 'Resolved' || item.status === 'Closed'
                          ? '#059669'
                          : item.status === 'In Progress' || item.status === 'Assigned'
                          ? '#2563EB'
                          : '#D97706',
                      fontSize: 11,
                      fontWeight: '700',
                    }}
                  >
                    {item.status}
                  </Text>
                </View>
              </View>

              <View style={{ width: 30, alignItems: 'flex-end' }}>
                <Ionicons name="chevron-forward-sharp" size={18} color={colors.textSecondary} />
              </View>
            </Pressable>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { fontSize: 24, fontWeight: '800' },
  subheading: { fontSize: 13, marginTop: 4 },
  refreshBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  refreshText: { fontSize: 12, fontWeight: '600' },

  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  statCard: { flex: 1, minWidth: 200, borderWidth: 1, borderRadius: 12, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
  iconBox: { width: 44, height: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  statMeta: { flex: 1 },
  statCount: { fontSize: 22, fontWeight: '800' },
  statTitle: { fontSize: 12, fontWeight: '600', marginTop: 2 },

  quickActionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  quickActionCard: { flex: 1, minWidth: 180, borderRadius: 12, padding: 18, justifyContent: 'center' },
  quickActionTitle: { color: '#FFF', fontSize: 16, fontWeight: '800', marginTop: 10 },
  quickActionSub: { color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 2 },

  tableContainer: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
  tableTitle: { fontSize: 16, fontWeight: '800' },
  tableSub: { fontSize: 12, marginTop: 2 },
  viewAllBtn: { paddingVertical: 4, paddingHorizontal: 8 },
  emptyBox: { padding: 30, alignItems: 'center' },
  tableRow: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, gap: 12 },
  rowTitle: { fontSize: 14, fontWeight: '700' },
  rowSub: { fontSize: 11, marginTop: 2 },
  severityBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
});
