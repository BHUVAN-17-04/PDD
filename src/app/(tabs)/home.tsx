import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, Pressable, ScrollView, Image, SafeAreaView, useColorScheme } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useApp } from '../../contexts/AppContext';
import { Colors, Spacing, Radius } from '../../constants/theme';
import { Button } from '../../components/ui/Button';
import { Ionicons } from '@expo/vector-icons';
import { t } from '../../translations/i18n';
import { complaintService, Complaint } from '../../services/complaintService';

export default function HomeScreen() {
  const { profile, logout } = useApp();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    submitted: 0,
    resolved: 0,
    closed: 0,
    reopened: 0,
  });
  const [recentComplaints, setRecentComplaints] = useState<Complaint[]>([]);
  const [topCategory, setTopCategory] = useState<string>('No complaints reported yet');
  const [topLocation, setTopLocation] = useState<string>('No active location reported');

  useFocusEffect(
    useCallback(() => {
      const loadDashboardData = async () => {
        const userId = profile?.id || '';
        const userComplaints = userId ? await complaintService.getComplaints(userId) : [];
        setRecentComplaints(userComplaints.slice(0, 3));

        const catCounts: Record<string, number> = {};
        const locCounts: Record<string, number> = {};

        const counts = userComplaints.reduce(
          (acc, c) => {
            acc.total++;
            const s = (c.status || '').toString();

            if (s === 'REOPENED') acc.reopened++;
            else if (s === 'CLOSED' || s === 'CITIZEN_CONFIRMED') acc.closed++;
            else if (s === 'RESOLVED' || s === 'Resolved') acc.resolved++;
            else if (s === 'CITIZEN_SUBMITTED' || s === 'REFERENCE_ID_ADDED' || s === 'Submitted') acc.submitted++;
            else acc.active++;

            const cat = c.issue_category || 'Other';
            catCounts[cat] = (catCounts[cat] || 0) + 1;

            const loc = c.village || c.mandal || c.district || '';
            if (loc) {
              locCounts[loc] = (locCounts[loc] || 0) + 1;
            }

            return acc;
          },
          { total: 0, active: 0, submitted: 0, resolved: 0, closed: 0, reopened: 0 }
        );

        let maxCat = userComplaints.length > 0 ? 'Other' : 'No complaints reported yet';
        let maxCatVal = 0;
        Object.entries(catCounts).forEach(([k, v]) => {
          if (v > maxCatVal) {
            maxCatVal = v;
            maxCat = k;
          }
        });

        let maxLoc = userComplaints.length > 0 ? (profile?.village || profile?.district || 'Registered District') : 'No active location reported';
        let maxLocVal = 0;
        Object.entries(locCounts).forEach(([k, v]) => {
          if (v > maxLocVal) {
            maxLocVal = v;
            maxLoc = k;
          }
        });

        setStats(counts);
        setTopCategory(maxCat);
        setTopLocation(maxLoc);
      };

      loadDashboardData();
    }, [profile])
  );

  const handleLogout = async () => {
    await logout();
    router.replace('/auth/login');
  };

  const greeting = () => {
    const hr = new Date().getHours();
    const name = profile?.full_name || 'Resident';
    if (hr < 12) return t('dashboard.greeting', { name });
    if (hr < 17) return `Good Afternoon, ${name}`;
    return `Good Evening, ${name}`;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header Section */}
        <View style={styles.header}>
          <View style={styles.headerProfileRow}>
            <Pressable
              onPress={() => router.push('/(tabs)/profile')}
              style={[styles.profileFrame, { borderColor: colors.primary }]}>
              {profile?.profile_photo_url ? (
                <Image source={{ uri: profile.profile_photo_url }} style={styles.profileImage} />
              ) : (
                <Ionicons name="person" size={22} color={colors.primary} />
              )}
            </Pressable>
            <View style={{ marginLeft: Spacing.two }}>
              <View style={styles.greetingRow}>
                <Text style={[styles.greetingText, { color: colors.text }]}>{greeting()}</Text>
                <View style={styles.livePulseTag}>
                  <View style={styles.livePulseDot} />
                  <Text style={styles.livePulseText}>LIVE</Text>
                </View>
              </View>
              <Text style={[styles.villageText, { color: colors.textSecondary }]}>
                <Ionicons name="location-sharp" size={14} color={colors.primary} />{' '}
                {profile?.village
                  ? `${profile.village} Village, ${profile.district || ''} District`
                  : 'Registered Resident'}
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <Pressable onPress={() => router.push('/admin/login' as any)} style={[styles.iconBtn, { backgroundColor: '#1E3A8A', borderColor: '#3B82F6' }]}>
              <Ionicons name="shield-checkmark" size={18} color="#FFF" />
            </Pressable>
            <Pressable onPress={() => router.push('/notifications')} style={[styles.iconBtn, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <Ionicons name="notifications-outline" size={20} color={colors.text} />
            </Pressable>
            <Pressable onPress={handleLogout} style={[styles.iconBtn, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <Ionicons name="log-out-outline" size={20} color={colors.critical} />
            </Pressable>
          </View>
        </View>

        {/* 5-Step Facilitator Workflow Action Bar */}
        <Text style={[styles.sectionTitle, { color: colors.text, marginTop: Spacing.three }]}>
          🚀 Rural Civic Complaint Workflow
        </Text>

        <View style={styles.workflowGrid}>
          <Pressable onPress={() => router.push('/(tabs)/report')} style={[styles.workflowCard, { backgroundColor: '#10B981', borderColor: '#059669' }]}>
            <Ionicons name="camera-sharp" size={24} color="#FFF" />
            <Text style={styles.workflowText}>📸 REPORT CIVIC ISSUE</Text>
          </Pressable>

          <Pressable onPress={() => router.push('/(tabs)/report')} style={[styles.workflowCard, { backgroundColor: '#3B82F6', borderColor: '#2563EB' }]}>
            <Ionicons name="create-sharp" size={24} color="#FFF" />
            <Text style={styles.workflowText}>📝 REVIEW COMPLAINT</Text>
          </Pressable>

          <Pressable onPress={() => router.push('/(tabs)/report')} style={[styles.workflowCard, { backgroundColor: '#8B5CF6', borderColor: '#7C3AED' }]}>
            <Ionicons name="open-sharp" size={24} color="#FFF" />
            <Text style={styles.workflowText}>🏛️ SUBMIT ON GOVT PORTAL</Text>
          </Pressable>

          <Pressable onPress={() => router.push('/(tabs)/report')} style={[styles.workflowCard, { backgroundColor: '#F59E0B', borderColor: '#D97706' }]}>
            <Ionicons name="barcode-sharp" size={24} color="#FFF" />
            <Text style={styles.workflowText}>🆔 ENTER GOVT REF ID</Text>
          </Pressable>

          <Pressable onPress={() => router.push('/(tabs)/complaints')} style={[styles.workflowCard, { backgroundColor: '#06B6D4', borderColor: '#0891B2', width: '100%' }]}>
            <Ionicons name="analytics-sharp" size={24} color="#FFF" />
            <Text style={styles.workflowText}>📱 TRACK COMPLAINT & OFFICIAL STATUS</Text>
          </Pressable>
        </View>

        {/* Comprehensive Analytics Dashboard Grid */}
        <Text style={[styles.sectionTitle, { color: colors.text, marginTop: Spacing.four }]}>
          📊 Complaint Resolution Analytics
        </Text>

        <View style={styles.statsGrid}>
          <View style={[styles.statsCard, { backgroundColor: colors.cardBg, borderColor: '#3B82F6' }]}>
            <Text style={[styles.statsNum, { color: '#3B82F6' }]}>{stats.total}</Text>
            <Text style={[styles.statsLabel, { color: colors.textSecondary }]}>Total Complaints</Text>
          </View>

          <View style={[styles.statsCard, { backgroundColor: colors.cardBg, borderColor: '#F59E0B' }]}>
            <Text style={[styles.statsNum, { color: '#F59E0B' }]}>{stats.active}</Text>
            <Text style={[styles.statsLabel, { color: colors.textSecondary }]}>Active / Prepared</Text>
          </View>

          <View style={[styles.statsCard, { backgroundColor: colors.cardBg, borderColor: '#06B6D4' }]}>
            <Text style={[styles.statsNum, { color: '#06B6D4' }]}>{stats.submitted}</Text>
            <Text style={[styles.statsLabel, { color: colors.textSecondary }]}>Citizen Submitted</Text>
          </View>

          <View style={[styles.statsCard, { backgroundColor: colors.cardBg, borderColor: '#10B981' }]}>
            <Text style={[styles.statsNum, { color: '#10B981' }]}>{stats.resolved}</Text>
            <Text style={[styles.statsLabel, { color: colors.textSecondary }]}>Govt Resolved</Text>
          </View>

          <View style={[styles.statsCard, { backgroundColor: colors.cardBg, borderColor: '#059669' }]}>
            <Text style={[styles.statsNum, { color: '#059669' }]}>{stats.closed}</Text>
            <Text style={[styles.statsLabel, { color: colors.textSecondary }]}>Citizen Closed</Text>
          </View>

          <View style={[styles.statsCard, { backgroundColor: colors.cardBg, borderColor: '#EF4444' }]}>
            <Text style={[styles.statsNum, { color: '#EF4444' }]}>{stats.reopened}</Text>
            <Text style={[styles.statsLabel, { color: colors.textSecondary }]}>Reopened Issues</Text>
          </View>
        </View>

        {/* Analytics Insights */}
        <View style={[styles.insightsBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={[styles.insightsTitle, { color: colors.text }]}>📌 Resolution Statistics & Insights</Text>
          <Text style={[styles.insightItem, { color: colors.textSecondary }]}>
            • Most Reported Category: <Text style={{ color: colors.primary, fontWeight: 'bold' }}>{topCategory}</Text>
          </Text>
          <Text style={[styles.insightItem, { color: colors.textSecondary }]}>
            • Most Active Location: <Text style={{ color: colors.text, fontWeight: 'bold' }}>{topLocation}</Text>
          </Text>
          <Text style={[styles.insightItem, { color: colors.textSecondary }]}>
            • Facilitator Safety Rating: <Text style={{ color: '#10B981', fontWeight: 'bold' }}>100% Zero Credentials Stored</Text>
          </Text>
        </View>

        {/* Recent Complaints */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('dashboard.recentComplaints')}</Text>
            <Pressable onPress={() => router.push('/(tabs)/complaints')}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>{t('dashboard.viewAll')}</Text>
            </Pressable>
          </View>

          {recentComplaints.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <Ionicons name="document-text-outline" size={36} color={colors.textSecondary} />
              <Text style={{ color: colors.textSecondary, marginTop: Spacing.two, fontWeight: '600' }}>{t('dashboard.noComplaints')}</Text>
            </View>
          ) : (
            recentComplaints.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => router.push(`/complaint/${c.id}`)}
                style={[styles.complaintCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.complaintCardTitle, { color: colors.text }]} numberOfLines={1}>{c.title}</Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                    Ref: {c.reference_number} • Govt Ref: {c.government_reference_id || 'Pending'}
                  </Text>
                  <View style={styles.complaintCardFooter}>
                    <View style={[styles.statusBadgePill, { backgroundColor: colors.primary + '15' }]}>
                      <Text style={[styles.statusText, { color: colors.primary }]}>{c.status}</Text>
                    </View>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: Spacing.three },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerProfileRow: { flexDirection: 'row', alignItems: 'center' },
  profileFrame: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, justifyContent: 'center', alignItems: 'center' },
  profileImage: { width: 40, height: 40, borderRadius: 20 },
  greetingRow: { flexDirection: 'row', alignItems: 'center' },
  greetingText: { fontSize: 16, fontWeight: 'bold' },
  livePulseTag: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(16, 185, 129, 0.15)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, marginLeft: 6 },
  livePulseDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981', marginRight: 4 },
  livePulseText: { fontSize: 9, fontWeight: 'bold', color: '#10B981' },
  villageText: { fontSize: 12, marginTop: 2 },
  headerActions: { flexDirection: 'row', gap: 6 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: Spacing.two },
  workflowGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.three },
  workflowCard: { width: '48%', padding: 12, borderRadius: Radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  workflowText: { fontSize: 11, fontWeight: 'bold', color: '#FFF', marginTop: 4, textAlign: 'center' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.three },
  statsCard: { width: '31%', padding: 10, borderRadius: Radius.md, borderWidth: 1, alignItems: 'center' },
  statsNum: { fontSize: 20, fontWeight: 'bold' },
  statsLabel: { fontSize: 10, fontWeight: '600', marginTop: 2, textAlign: 'center' },
  insightsBox: { padding: Spacing.three, borderRadius: Radius.md, borderWidth: 1, marginBottom: Spacing.three },
  insightsTitle: { fontSize: 14, fontWeight: 'bold', marginBottom: 6 },
  insightItem: { fontSize: 12, marginVertical: 2 },
  section: { marginTop: Spacing.two },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  emptyCard: { padding: Spacing.four, alignItems: 'center', borderRadius: Radius.md, borderWidth: 1 },
  complaintCard: { flexDirection: 'row', alignItems: 'center', padding: Spacing.three, borderRadius: Radius.md, borderWidth: 1, marginBottom: 8 },
  complaintCardTitle: { fontSize: 14, fontWeight: 'bold' },
  complaintCardFooter: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  statusBadgePill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  statusText: { fontSize: 11, fontWeight: 'bold' },
});
