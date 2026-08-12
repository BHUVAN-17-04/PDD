import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  ActivityIndicator, useColorScheme, TextInput, Alert, Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/theme';
import { useApp } from '../../../contexts/AppContext';
import { useRoleGuard } from '../../../hooks/useRoleGuard';
import { supabase } from '../../../services/supabase';

const PROGRESS_STEPS = [
  { status: 'Assigned', label: 'Accepted', icon: 'checkmark-circle-outline', color: '#3B82F6' },
  { status: 'In Progress', label: 'In Progress', icon: 'construct-outline', color: '#F59E0B' },
  { status: 'Resolved', label: 'Work Done', icon: 'checkmark-done-circle-outline', color: '#10B981' },
];

export default function WorkUpdatesScreen() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const { profile } = useApp();
  const { role } = useRoleGuard(['field_worker', 'mandal_authority', 'district_authority', 'state_authority', 'super_admin']);

  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [remark, setRemark] = useState('');
  const [updating, setUpdating] = useState(false);
  const [newStatus, setNewStatus] = useState('');

  useEffect(() => { loadAssigned(); }, []);

  const loadAssigned = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('complaints')
        .select('id, title, status, severity, village, mandal, district, ref_number, description, assigned_officer_email, updated_at, created_at')
        .order('updated_at', { ascending: false });

      // Field workers only see assigned to them
      if (role === 'field_worker') {
        query = query.eq('assigned_officer_email', (profile as any)?.email || '');
      }

      const { data, error } = await query;
      if (!error && data) {
        setComplaints(data);
      } else {
        setComplaints([]);
      }
    } catch {
      setComplaints([]);
    } finally {
      setLoading(false);
    }
  };

  const openUpdate = (complaint: any) => {
    setSelectedComplaint(complaint);
    setNewStatus(complaint.status);
    setRemark('');
    setModalVisible(true);
  };

  const handleUpdate = async () => {
    if (!selectedComplaint || !newStatus) return;
    if (!remark.trim()) {
      Alert.alert('Required', 'Please add a remark/progress note before updating.');
      return;
    }
    setUpdating(true);
    try {
      const { error } = await supabase
        .from('complaints')
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selectedComplaint.id);

      if (error) {
        Alert.alert('Error', error.message);
      } else {
        Alert.alert('Updated', `Complaint ${selectedComplaint.ref_number} status updated to "${newStatus}".`);
        setModalVisible(false);
        await loadAssigned();
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Update failed.');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusColor = (status: string) => {
    if (status === 'Resolved' || status === 'Closed') return { bg: '#D1FAE5', text: '#059669' };
    if (status === 'In Progress') return { bg: '#DBEAFE', text: '#2563EB' };
    if (status === 'Assigned') return { bg: '#E0E7FF', text: '#4338CA' };
    return { bg: '#FEF3C7', text: '#D97706' };
  };

  const getSeverityColor = (severity: string) => {
    if (severity === 'Critical') return { bg: '#FEE2E2', text: '#DC2626' };
    if (severity === 'High') return { bg: '#FFEDD5', text: '#D97706' };
    return { bg: '#E0E7FF', text: '#4338CA' };
  };

  const activeCount = complaints.filter(c => c.status === 'Assigned' || c.status === 'In Progress').length;
  const doneCount = complaints.filter(c => c.status === 'Resolved' || c.status === 'Closed').length;

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Work Updates</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            {role === 'field_worker'
              ? `Assigned to: ${(profile as any)?.full_name || (profile as any)?.email || 'You'}`
              : 'All assigned complaints'}
          </Text>
        </View>
        <Pressable
          onPress={loadAssigned}
          style={[styles.refreshBtn, { backgroundColor: colors.cardBg, borderColor: colors.border }]}
        >
          <Ionicons name="refresh-sharp" size={16} color={colors.text} />
        </Pressable>
      </View>

      {/* Summary Bar */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}>
          <Text style={[styles.summaryCount, { color: '#2563EB' }]}>{activeCount}</Text>
          <Text style={[styles.summaryLabel, { color: '#1D4ED8' }]}>Active</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: '#D1FAE5', borderColor: '#A7F3D0' }]}>
          <Text style={[styles.summaryCount, { color: '#059669' }]}>{doneCount}</Text>
          <Text style={[styles.summaryLabel, { color: '#047857' }]}>Completed</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: '#F3F4F6', borderColor: '#E5E7EB' }]}>
          <Text style={[styles.summaryCount, { color: '#374151' }]}>{complaints.length}</Text>
          <Text style={[styles.summaryLabel, { color: '#6B7280' }]}>Total</Text>
        </View>
      </View>

      {/* Complaint List */}
      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : complaints.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="clipboard-outline" size={56} color={colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No Assignments Yet</Text>
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
            You have no complaints assigned to you. Check back later.
          </Text>
        </View>
      ) : (
        complaints.map(c => {
          const sc = getStatusColor(c.status);
          const sev = getSeverityColor(c.severity);
          return (
            <View key={c.id} style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              {/* Card Header */}
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={2}>{c.title}</Text>
                  <Text style={[styles.cardRef, { color: colors.textSecondary }]}>
                    {c.ref_number} • {c.village}, {c.mandal}
                  </Text>
                </View>
                <View style={[styles.severityBadge, { backgroundColor: sev.bg }]}>
                  <Text style={[styles.badgeText, { color: sev.text }]}>{c.severity || 'Medium'}</Text>
                </View>
              </View>

              {/* Description */}
              <Text style={[styles.cardDesc, { color: colors.textSecondary }]} numberOfLines={2}>
                {c.description || 'No description provided.'}
              </Text>

              {/* Progress Steps */}
              <View style={styles.progressRow}>
                {PROGRESS_STEPS.map((step, idx) => {
                  const isActive = c.status === step.status;
                  const isDone = PROGRESS_STEPS.findIndex(s => s.status === c.status) > idx;
                  return (
                    <React.Fragment key={step.status}>
                      <View style={styles.progressStep}>
                        <Ionicons
                          name={step.icon as any}
                          size={22}
                          color={isActive ? step.color : isDone ? '#10B981' : colors.border}
                        />
                        <Text style={[
                          styles.progressLabel,
                          { color: isActive ? step.color : isDone ? '#10B981' : colors.textSecondary },
                          (isActive || isDone) && { fontWeight: '700' },
                        ]}>
                          {step.label}
                        </Text>
                      </View>
                      {idx < PROGRESS_STEPS.length - 1 && (
                        <View style={[styles.progressLine, { backgroundColor: isDone ? '#10B981' : colors.border }]} />
                      )}
                    </React.Fragment>
                  );
                })}
              </View>

              {/* Footer */}
              <View style={styles.cardFooter}>
                <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
                  <Text style={[styles.badgeText, { color: sc.text }]}>{c.status}</Text>
                </View>
                {(c.status !== 'Resolved' && c.status !== 'Closed') && (
                  <Pressable
                    style={[styles.updateBtn, { backgroundColor: colors.primary }]}
                    onPress={() => openUpdate(c)}
                  >
                    <Ionicons name="create-sharp" size={14} color="#FFF" />
                    <Text style={styles.updateBtnText}>Update Status</Text>
                  </Pressable>
                )}
                {(c.status === 'Resolved' || c.status === 'Closed') && (
                  <View style={styles.doneTag}>
                    <Ionicons name="checkmark-circle-sharp" size={14} color="#059669" />
                    <Text style={[styles.doneText, { color: '#059669' }]}>Work Completed</Text>
                  </View>
                )}
              </View>
            </View>
          );
        })
      )}

      {/* Update Status Modal */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="formSheet">
        <ScrollView contentContainerStyle={[styles.modalScroll, { backgroundColor: colors.background }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Update Progress</Text>
            <Pressable onPress={() => setModalVisible(false)}>
              <Ionicons name="close-sharp" size={24} color={colors.text} />
            </Pressable>
          </View>

          {selectedComplaint && (
            <View style={[styles.selectedCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <Text style={[styles.selectedTitle, { color: colors.text }]}>{selectedComplaint.title}</Text>
              <Text style={[styles.selectedRef, { color: colors.textSecondary }]}>{selectedComplaint.ref_number}</Text>
            </View>
          )}

          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>New Status *</Text>
          <View style={styles.statusPicker}>
            {PROGRESS_STEPS.map(step => (
              <Pressable
                key={step.status}
                onPress={() => setNewStatus(step.status)}
                style={[
                  styles.statusBtn,
                  { borderColor: newStatus === step.status ? step.color : colors.border },
                  newStatus === step.status && { backgroundColor: step.color + '18' },
                ]}
              >
                <Ionicons name={step.icon as any} size={20} color={newStatus === step.status ? step.color : colors.textSecondary} />
                <Text style={[styles.statusBtnText, { color: newStatus === step.status ? step.color : colors.text, fontWeight: newStatus === step.status ? '700' : '500' }]}>
                  {step.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Progress Remark *</Text>
          <TextInput
            style={[styles.remarkInput, { backgroundColor: colors.cardBg, borderColor: colors.border, color: colors.text }]}
            placeholder="Describe the work done, findings, or next steps..."
            placeholderTextColor={colors.textSecondary}
            value={remark}
            onChangeText={setRemark}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />

          <Pressable
            style={[styles.submitBtn, { backgroundColor: colors.primary }, updating && { opacity: 0.7 }]}
            onPress={handleUpdate}
            disabled={updating}
          >
            {updating
              ? <ActivityIndicator color="#FFF" size="small" />
              : <>
                  <Ionicons name="save-sharp" size={18} color="#FFF" />
                  <Text style={styles.submitBtnText}>Save Update</Text>
                </>
            }
          </Pressable>
        </ScrollView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, gap: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { fontSize: 22, fontWeight: '800' },
  sub: { fontSize: 13, marginTop: 2 },
  refreshBtn: { padding: 10, borderWidth: 1, borderRadius: 8 },
  summaryRow: { flexDirection: 'row', gap: 12 },
  summaryCard: { flex: 1, borderWidth: 1, borderRadius: 12, padding: 14, alignItems: 'center' },
  summaryCount: { fontSize: 28, fontWeight: '900' },
  summaryLabel: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  emptyBox: { alignItems: 'center', paddingVertical: 60, gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptySub: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  card: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  cardTitle: { fontSize: 15, fontWeight: '700', lineHeight: 20 },
  cardRef: { fontSize: 12, marginTop: 3 },
  cardDesc: { fontSize: 13, lineHeight: 18 },
  progressRow: { flexDirection: 'row', alignItems: 'center' },
  progressStep: { alignItems: 'center', gap: 4, flex: 1 },
  progressLabel: { fontSize: 11, textAlign: 'center' },
  progressLine: { height: 2, flex: 0.5, marginBottom: 12 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  severityBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  updateBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8 },
  updateBtnText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  doneTag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  doneText: { fontSize: 12, fontWeight: '600' },
  // Modal
  modalScroll: { padding: 24, gap: 16 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 20, fontWeight: '800' },
  selectedCard: { borderWidth: 1, borderRadius: 12, padding: 14 },
  selectedTitle: { fontSize: 15, fontWeight: '700' },
  selectedRef: { fontSize: 12, marginTop: 4 },
  sectionLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  statusPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statusBtn: { flex: 1, minWidth: 120, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 10, borderWidth: 1.5 },
  statusBtnText: { fontSize: 13 },
  remarkInput: { borderWidth: 1, borderRadius: 10, padding: 14, fontSize: 14, minHeight: 100 },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12, paddingVertical: 14 },
  submitBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
});
