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
import { Colors } from '../../../constants/theme';
import { Complaint } from '../../../services/complaintService';
import { adminService } from '../../../services/adminService';

export default function SLAEscalationScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [overdueList, setOverdueList] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEscalations();
  }, []);

  const loadEscalations = async () => {
    setLoading(true);
    const data = await adminService.getOverdueComplaints();
    setOverdueList(data);
    setLoading(false);
  };

  const handleEscalateHigher = async (item: Complaint) => {
    alert(`Escalation Notice Dispatched! Re-assigned Ref #${item.ref_number} directly to District Collector Office for priority intervention.`);
    await adminService.updateComplaintStatus(item.id, 'In Progress', 'SLA Overdue: Escalated to District Collector Office', 'District Collector Taskforce');
    loadEscalations();
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#DC2626" />
        <Text style={{ color: colors.textSecondary, marginTop: 10 }}>Scanning SLA Overdue Escalations...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>SLA Overdue Escalation Center</Text>
          <Text style={[styles.subTitle, { color: colors.textSecondary }]}>
            Automated monitoring for overdue complaints exceeding resolution SLA thresholds ({overdueList.length} escalated)
          </Text>
        </View>
        <Pressable onPress={loadEscalations} style={[styles.refreshBtn, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Ionicons name="refresh-sharp" size={16} color={colors.text} />
          <Text style={[styles.refreshText, { color: colors.text }]}>Refresh Escalations</Text>
        </Pressable>
      </View>

      {/* SLA RULES BANNER */}
      <View style={[styles.slaRulesCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        <Text style={[styles.rulesTitle, { color: colors.text }]}>SLA Resolution Targets & Escalation Rules:</Text>
        <View style={styles.rulesRow}>
          <Text style={{ fontSize: 12, color: '#DC2626', fontWeight: '700' }}>🔴 Critical: 24 Hours</Text>
          <Text style={{ fontSize: 12, color: '#D97706', fontWeight: '700' }}>🟠 High: 3 Days</Text>
          <Text style={{ fontSize: 12, color: '#2563EB', fontWeight: '700' }}>🔵 Medium: 7 Days</Text>
          <Text style={{ fontSize: 12, color: '#059669', fontWeight: '700' }}>🟢 Low: 14 Days</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.listGrid} showsVerticalScrollIndicator={false}>
        {overdueList.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Ionicons name="checkmark-circle-sharp" size={54} color="#10B981" />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No Overdue Complaints!</Text>
            <Text style={{ color: colors.textSecondary, marginTop: 4 }}>All department issues are currently being resolved within their assigned SLA timeframe.</Text>
          </View>
        ) : (
          overdueList.map((item) => (
            <View key={item.id} style={[styles.escalateCard, { backgroundColor: colors.cardBg, borderColor: '#FCA5A5' }]}>
              <View style={styles.cardHeader}>
                <View style={styles.alertBadge}>
                  <Ionicons name="flame-sharp" size={14} color="#FFF" />
                  <Text style={styles.alertBadgeText}>SLA OVERDUE</Text>
                </View>
                <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '700' }}>REF: {item.ref_number}</Text>
              </View>

              <Text style={[styles.itemTitle, { color: colors.text }]}>{item.title}</Text>
              <Text style={[styles.itemLoc, { color: colors.textSecondary }]}>
                📍 {item.village}, {item.mandal}, {item.district}
              </Text>

              <View style={[styles.metaRow, { backgroundColor: colors.background }]}>
                <Text style={{ fontSize: 12, color: colors.text }}>Severity: <Text style={{ fontWeight: '800', color: '#DC2626' }}>{item.severity}</Text></Text>
                <Text style={{ fontSize: 12, color: colors.text }}>Assigned Officer: <Text style={{ fontWeight: '700' }}>{item.assigned_officer || 'Unassigned'}</Text></Text>
              </View>

              <View style={styles.cardFooter}>
                <Pressable onPress={() => router.push(`/admin/issues/${item.id}` as any)} style={[styles.btn, { backgroundColor: colors.background }]}>
                  <Text style={{ color: colors.text, fontSize: 12, fontWeight: '600' }}>Inspect Issue</Text>
                </Pressable>
                <Pressable onPress={() => handleEscalateHigher(item)} style={[styles.btn, { backgroundColor: '#DC2626' }]}>
                  <Ionicons name="arrow-up-circle-sharp" size={16} color="#FFF" />
                  <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '700' }}>Escalate to District Collector</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '800' },
  subTitle: { fontSize: 12, marginTop: 2 },
  refreshBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  refreshText: { fontSize: 12, fontWeight: '600' },

  slaRulesCard: { borderWidth: 1, borderRadius: 10, padding: 14 },
  rulesTitle: { fontSize: 13, fontWeight: '800' },
  rulesRow: { flexDirection: 'row', gap: 16, marginTop: 6 },

  listGrid: { gap: 14 },
  emptyCard: { borderWidth: 1, borderRadius: 12, padding: 40, alignItems: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '800', marginTop: 12 },

  escalateCard: { borderWidth: 1.5, borderRadius: 12, padding: 16, gap: 10 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  alertBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#DC2626', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  alertBadgeText: { color: '#FFF', fontSize: 10, fontWeight: '800' },
  itemTitle: { fontSize: 16, fontWeight: '800' },
  itemLoc: { fontSize: 12 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 10, borderRadius: 6 },
  cardFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6 },
});
