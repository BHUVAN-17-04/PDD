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
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/theme';
import { adminService } from '../../../services/adminService';
import { Complaint, complaintService } from '../../../services/complaintService';

export default function ReportsAnalyticsScreen() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [reportType, setReportType] = useState<'daily' | 'weekly' | 'monthly'>('monthly');

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    setLoading(true);
    const m = await adminService.getDashboardMetrics();
    setMetrics(m);
    setLoading(false);
  };

  const handleExportCSV = async () => {
    const complaints = await complaintService.getAllComplaints();
    let csvContent = 'Ref Number,Title,Category,Severity,Status,Village,Mandal,District,Date\n';
    complaints.forEach((c: Complaint) => {
      csvContent += `"${c.ref_number || c.reference_number}","${c.title.replace(/"/g, '""')}","${c.issue_category}","${c.severity}","${c.status}","${c.village}","${c.mandal}","${c.district}","${c.created_at}"\n`;
    });

    if (typeof window !== 'undefined') {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `grammapp_civic_reports_${reportType}_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      alert('CSV Export Generated Successfully!');
    } else {
      alert('CSV Data Generated (Check console for raw content)');
      console.log(csvContent);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.textSecondary, marginTop: 10 }}>Compiling Analytics & Reports...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Reports & Analytics Export Center</Text>
          <Text style={[styles.subTitle, { color: colors.textSecondary }]}>
            Generate resolution reports, department audits, and export CSV/PDF data for District Administration
          </Text>
        </View>

        <Pressable onPress={handleExportCSV} style={[styles.exportBtn, { backgroundColor: '#059669' }]}>
          <Ionicons name="download-sharp" size={16} color="#FFF" />
          <Text style={styles.exportBtnText}>Export CSV Report</Text>
        </Pressable>
      </View>

      {/* TIMELINE TABS */}
      <View style={[styles.tabRow, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        {(['daily', 'weekly', 'monthly'] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setReportType(t)}
            style={[
              styles.tabBtn,
              {
                backgroundColor: reportType === t ? colors.primary : 'transparent',
              },
            ]}
          >
            <Text style={{ color: reportType === t ? '#FFF' : colors.text, fontSize: 13, fontWeight: '700', textTransform: 'capitalize' }}>
              {t} Report
            </Text>
          </Pressable>
        ))}
      </View>

      {/* METRICS & BREAKDOWN CARDS */}
      <ScrollView contentContainerStyle={styles.reportsGrid} showsVerticalScrollIndicator={false}>
        {/* SUMMARY CARDS */}
        <View style={styles.metricsGrid}>
          <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Text style={styles.cardLabel}>TOTAL COMPLAINTS LOGGED</Text>
            <Text style={[styles.cardVal, { color: colors.text }]}>{metrics.total}</Text>
            <Text style={{ fontSize: 11, color: '#10B981', marginTop: 4 }}>↑ 12% vs previous period</Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Text style={styles.cardLabel}>RESOLUTION RATE</Text>
            <Text style={[styles.cardVal, { color: '#059669' }]}>
              {metrics.total > 0 ? Math.round(((metrics.resolved + metrics.closed) / metrics.total) * 100) : 100}%
            </Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 4 }}>Target SLA: 85%</Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Text style={styles.cardLabel}>CRITICAL OVERDUE CASES</Text>
            <Text style={[styles.cardVal, { color: '#DC2626' }]}>{metrics.critical}</Text>
            <Text style={{ fontSize: 11, color: '#DC2626', marginTop: 4 }}>Requires immediate Sarpanch action</Text>
          </View>
        </View>

        {/* CATEGORY BREAKDOWN TABLE */}
        <View style={[styles.sectionCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Issue Breakdown by Category</Text>
          <View style={{ marginTop: 12, gap: 10 }}>
            {Object.entries(metrics.categoryCounts || {}).map(([cat, count]: any) => (
              <View key={cat} style={[styles.catRow, { borderBottomColor: colors.border }]}>
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '700' }}>{cat}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Text style={{ color: colors.primary, fontSize: 14, fontWeight: '800' }}>{count} cases</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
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
  exportBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
  exportBtnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },

  tabRow: { flexDirection: 'row', borderWidth: 1, borderRadius: 10, padding: 4, gap: 4, alignSelf: 'flex-start' },
  tabBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },

  reportsGrid: { gap: 16 },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  card: { flex: 1, minWidth: 220, borderWidth: 1, borderRadius: 12, padding: 18 },
  cardLabel: { fontSize: 10, fontWeight: '800', color: '#6B7280', letterSpacing: 0.5 },
  cardVal: { fontSize: 28, fontWeight: '800', marginTop: 4 },

  sectionCard: { borderWidth: 1, borderRadius: 12, padding: 18 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  catRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1 },
});
