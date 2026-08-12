import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  ActivityIndicator, useColorScheme,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';
import { supabase } from '../../services/supabase';
import { complaintService, Complaint } from '../../services/complaintService';
import { useApp } from '../../contexts/AppContext';
import { useRoleGuard, getDashboardTitle, AppRole } from '../../hooks/useRoleGuard';

export default function AdminDashboardScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const { profile } = useApp();
  const { role, jurisdiction } = useRoleGuard([
    'super_admin', 'state_authority', 'district_authority', 'mandal_authority', 'field_worker',
  ]);

  const [metrics, setMetrics] = useState<any>(null);
  const [recentComplaints, setRecentComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadDashboard(); }, [role]);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      let query = supabase.from('complaints').select('status, severity');

      // ── Jurisdiction filter — each role sees only their scope ──────────────
      if (role === 'state_authority' && jurisdiction.state) {
        query = query.eq('state', jurisdiction.state);
      } else if (role === 'district_authority' && jurisdiction.district) {
        query = query.eq('district', jurisdiction.district);
      } else if (role === 'mandal_authority' && jurisdiction.mandal) {
        query = query.eq('mandal', jurisdiction.mandal);
      } else if (role === 'field_worker') {
        // Field workers see only complaints assigned to them
        query = query.eq('assigned_officer_email', (profile as any)?.email || '');
      }
      // super_admin: no filter → sees everything

      const { data: complaints } = await query;
      const all = complaints || [];

      // Calculate metrics from actual DB data
      const m = {
        total: all.length,
        pending: all.filter(c => c.status === 'Pending').length,
        verified: all.filter(c => c.status === 'Verified').length,
        assigned: all.filter(c => c.status === 'Assigned').length,
        inProgress: all.filter(c => c.status === 'In Progress').length,
        resolved: all.filter(c => c.status === 'Resolved').length,
        closed: all.filter(c => c.status === 'Closed').length,
        critical: all.filter(c => c.severity === 'Critical').length,
        activeOfficers: 0,
        activeVillages: 0,
      };

      // Officers count (scoped to jurisdiction)
      let officersQ = supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('is_active', true)
        .neq('role', 'citizen');
      if (role === 'state_authority' && jurisdiction.state)
        officersQ = officersQ.eq('state', jurisdiction.state);
      else if (role === 'district_authority' && jurisdiction.district)
        officersQ = officersQ.eq('district', jurisdiction.district);
      else if (role === 'mandal_authority' && jurisdiction.mandal)
        officersQ = officersQ.eq('mandal', jurisdiction.mandal);
      const { count: officerCount } = await officersQ;
      m.activeOfficers = officerCount || 0;

      setMetrics(m);

      // Recent complaints (top 5 scoped)
      const all5 = await complaintService.getAllComplaints();
      let scoped = all5;
      if (role === 'state_authority' && jurisdiction.state)
        scoped = all5.filter(c => (c as any).state === jurisdiction.state);
      else if (role === 'district_authority' && jurisdiction.district)
        scoped = all5.filter(c => c.district === jurisdiction.district);
      else if (role === 'mandal_authority' && jurisdiction.mandal)
        scoped = all5.filter(c => c.mandal === jurisdiction.mandal);
      else if (role === 'field_worker')
        scoped = all5.filter(c => (c as any).assigned_officer_email === (profile as any)?.email);
      setRecentComplaints(scoped.slice(0, 5));
    } catch {
      setMetrics({ total: 0, pending: 0, verified: 0, assigned: 0, inProgress: 0, resolved: 0, closed: 0, critical: 0, activeOfficers: 0, activeVillages: 0 });
      setRecentComplaints([]);
    } finally {
      setLoading(false);
    }
  };

  const dashboardTitle = getDashboardTitle(role as AppRole);

  // Jurisdiction subtitle
  const jurisdictionLabel = role === 'super_admin'
    ? 'All States • All Districts • All Mandals'
    : role === 'state_authority'
    ? `State: ${jurisdiction.state || '—'}`
    : role === 'district_authority'
    ? `${jurisdiction.district || '—'} District, ${jurisdiction.state || '—'}`
    : role === 'mandal_authority'
    ? `${jurisdiction.mandal || '—'} Mandal, ${jurisdiction.district || '—'}`
    : role === 'field_worker'
    ? `Assigned to: ${jurisdiction.village || jurisdiction.mandal || '—'}`
    : '';

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.textSecondary, marginTop: 10 }}>Loading Dashboard...</Text>
      </View>
    );
  }

  const statCards = role === 'field_worker'
    ? [
        { title: 'Assigned to Me', count: metrics.total, icon: 'clipboard-sharp', color: '#2563EB', bg: '#EFF6FF' },
        { title: 'Pending', count: metrics.pending, icon: 'time-sharp', color: '#F59E0B', bg: '#FEF3C7' },
        { title: 'In Progress', count: metrics.inProgress, icon: 'construct-sharp', color: '#3B82F6', bg: '#DBEAFE' },
        { title: 'Completed', count: metrics.resolved + metrics.closed, icon: 'checkmark-circle-sharp', color: '#10B981', bg: '#D1FAE5' },
      ]
    : [
        { title: 'Total Issues', count: metrics.total, icon: 'documents-sharp', color: '#2563EB', bg: '#EFF6FF' },
        { title: 'Pending Action', count: metrics.pending, icon: 'time-sharp', color: '#F59E0B', bg: '#FEF3C7' },
        { title: 'Verified / Queue', count: metrics.verified, icon: 'shield-checkmark-sharp', color: '#8B5CF6', bg: '#F3E8FF' },
        { title: 'Assigned / In Progress', count: metrics.assigned + metrics.inProgress, icon: 'construct-sharp', color: '#3B82F6', bg: '#DBEAFE' },
        { title: 'Resolved & Closed', count: metrics.resolved + metrics.closed, icon: 'checkmark-circle-sharp', color: '#10B981', bg: '#D1FAE5' },
        { title: 'Critical Overdue', count: metrics.critical, icon: 'warning-sharp', color: '#EF4444', bg: '#FEE2E2' },
        { title: 'Active Officers', count: metrics.activeOfficers, icon: 'people-sharp', color: '#06B6D4', bg: '#CFFAFE' },
        { title: 'Active Villages', count: metrics.activeVillages, icon: 'home-sharp', color: '#6366F1', bg: '#E0E7FF' },
      ];

  const quickActions = role === 'field_worker'
    ? [
        { label: 'My Assignments', sub: 'View & update work', icon: 'clipboard-sharp', color: '#2563EB', route: '/admin/issues' },
        { label: 'Location Map', sub: 'See assigned areas', icon: 'map-sharp', color: '#8B5CF6', route: '/admin/map' },
        { label: 'Update Work', sub: 'Add progress notes', icon: 'create-sharp', color: '#059669', route: '/admin/verification' },
        { label: 'My Profile', sub: 'View details', icon: 'person-sharp', color: '#DC2626', route: '/admin/profile' },
      ]
    : [
        { label: 'Issue Table', sub: 'Manage & assign cases', icon: 'list-sharp', color: '#2563EB', route: '/admin/issues' },
        { label: 'GIS Map', sub: 'Visual issue clusters', icon: 'map-sharp', color: '#8B5CF6', route: '/admin/map' },
        ...(role !== 'field_worker' ? [{ label: 'Officers Roster', sub: 'Manage departments', icon: 'person-add-sharp', color: '#059669', route: '/admin/officers' }] : []),
        { label: 'SLA Overdue', sub: 'Escalate critical cases', icon: 'flame-sharp', color: '#DC2626', route: '/admin/escalation' },
      ];

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      {/* Top Banner */}
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.heading, { color: colors.text }]}>{dashboardTitle}</Text>
          <Text style={[styles.subheading, { color: colors.textSecondary }]}>{jurisdictionLabel}</Text>
          <Text style={[styles.subheading2, { color: colors.textSecondary }]}>
            Real-time public infrastructure monitoring
          </Text>
        </View>
        <Pressable
          onPress={loadDashboard}
          style={[styles.refreshBtn, { backgroundColor: colors.cardBg, borderColor: colors.border }]}
        >
          <Ionicons name="refresh-sharp" size={16} color={colors.text} />
          <Text style={[styles.refreshText, { color: colors.text }]}>Refresh</Text>
        </Pressable>
      </View>

      {/* Stat Cards Grid */}
      <View style={styles.statsGrid}>
        {statCards.map((card, idx) => (
          <View key={idx} style={[styles.statCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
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

      {/* Quick Actions */}
      <View style={styles.quickActionsRow}>
        {quickActions.map((a, i) => (
          <Pressable
            key={i}
            onPress={() => router.push(a.route as any)}
            style={[styles.quickActionCard, { backgroundColor: a.color }]}
          >
            <Ionicons name={a.icon as any} size={24} color="#FFF" />
            <Text style={styles.quickActionTitle}>{a.label}</Text>
            <Text style={styles.quickActionSub}>{a.sub}</Text>
          </Pressable>
        ))}
      </View>

      {/* Recent Complaints Table */}
      <View style={[styles.tableContainer, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        <View style={[styles.tableHeader, { borderBottomColor: colors.border }]}>
          <View>
            <Text style={[styles.tableTitle, { color: colors.text }]}>
              {role === 'field_worker' ? 'My Assigned Issues' : 'Recent Civic Issue Reports'}
            </Text>
            <Text style={[styles.tableSub, { color: colors.textSecondary }]}>
              {jurisdictionLabel}
            </Text>
          </View>
          <Pressable onPress={() => router.push('/admin/issues' as any)} style={styles.viewAllBtn}>
            <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>View All →</Text>
          </Pressable>
        </View>

        {recentComplaints.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="documents-outline" size={32} color={colors.textSecondary} />
            <Text style={{ color: colors.textSecondary, marginTop: 8 }}>No complaints in your jurisdiction yet.</Text>
          </View>
        ) : (
          recentComplaints.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => router.push(`/admin/issues/${item.id}` as any)}
              style={[styles.tableRow, { borderBottomColor: colors.border }]}
            >
              <View style={{ flex: 2 }}>
                <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>{item.title}</Text>
                <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                  {item.village}, {item.mandal} • {item.ref_number}
                </Text>
              </View>
              <View style={[styles.severityBadge, {
                backgroundColor: item.severity === 'Critical' ? '#FEE2E2' : item.severity === 'High' ? '#FFEDD5' : '#E0E7FF',
              }]}>
                <Text style={{
                  color: item.severity === 'Critical' ? '#DC2626' : item.severity === 'High' ? '#D97706' : '#4338CA',
                  fontSize: 11, fontWeight: '700',
                }}>{item.severity || 'Medium'}</Text>
              </View>
              <View style={[styles.statusBadge, {
                backgroundColor: (item.status === 'Resolved' || item.status === 'Closed') ? '#D1FAE5'
                  : (item.status === 'In Progress' || item.status === 'Assigned') ? '#DBEAFE' : '#FEF3C7',
              }]}>
                <Text style={{
                  color: (item.status === 'Resolved' || item.status === 'Closed') ? '#059669'
                    : (item.status === 'In Progress' || item.status === 'Assigned') ? '#2563EB' : '#D97706',
                  fontSize: 11, fontWeight: '700',
                }}>{item.status}</Text>
              </View>
              <Ionicons name="chevron-forward-sharp" size={18} color={colors.textSecondary} />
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
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heading: { fontSize: 22, fontWeight: '800' },
  subheading: { fontSize: 13, marginTop: 2, fontWeight: '600' },
  subheading2: { fontSize: 12, marginTop: 2 },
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
  tableSub: { fontSize: 11, marginTop: 2 },
  viewAllBtn: { paddingVertical: 4, paddingHorizontal: 8 },
  emptyBox: { padding: 30, alignItems: 'center' },
  tableRow: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, gap: 12 },
  rowTitle: { fontSize: 14, fontWeight: '700' },
  rowSub: { fontSize: 11, marginTop: 2 },
  severityBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
});
