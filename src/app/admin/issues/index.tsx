import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  ActivityIndicator,
  useColorScheme,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/theme';
import { Complaint, complaintService } from '../../../services/complaintService';
import { adminService, GovernmentOfficer } from '../../../services/adminService';

export default function IssueManagementScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [officers, setOfficers] = useState<GovernmentOfficer[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Modal for quick status update & officer assignment
  const [activeItem, setActiveItem] = useState<Complaint | null>(null);
  const [newStatus, setNewStatus] = useState<Complaint['status']>('Assigned');
  const [assignedOfficer, setAssignedOfficer] = useState('');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const data = await complaintService.getAllComplaints();
    const offs = await adminService.getOfficers();
    setComplaints(data);
    setOfficers(offs);
    setLoading(false);
  };

  const filteredComplaints = complaints.filter((c) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (c.title || '').toLowerCase().includes(q) ||
      (c.village || '').toLowerCase().includes(q) ||
      (c.ref_number || '').toLowerCase().includes(q) ||
      (c.issue_category || '').toLowerCase().includes(q);

    const matchesStatus = selectedStatus === 'All' || c.status === selectedStatus;
    const matchesSeverity = selectedSeverity === 'All' || c.severity === selectedSeverity;
    const matchesCategory = selectedCategory === 'All' || c.issue_category === selectedCategory;

    return matchesSearch && matchesStatus && matchesSeverity && matchesCategory;
  });

  const openActionModal = (item: Complaint) => {
    setActiveItem(item);
    setNewStatus(item.status || 'Assigned');
    setAssignedOfficer(item.assigned_officer || officers[0]?.fullName || '');
    setRemarks(item.admin_remarks || '');
  };

  const handleSaveAction = async () => {
    if (!activeItem) return;
    setSaving(true);
    await adminService.updateComplaintStatus(
      activeItem.id,
      newStatus,
      remarks,
      assignedOfficer
    );
    setSaving(false);
    setActiveItem(null);
    loadData();
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.textSecondary, marginTop: 10 }}>Loading Issue Registry...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Issue Management & Dispatch</Text>
          <Text style={[styles.subTitle, { color: colors.textSecondary }]}>
            Inspect, filter, verify, and assign civic issues to government officers ({filteredComplaints.length} issues)
          </Text>
        </View>
        <Pressable onPress={loadData} style={[styles.refreshBtn, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Ionicons name="refresh-sharp" size={16} color={colors.text} />
          <Text style={[styles.refreshText, { color: colors.text }]}>Reload Table</Text>
        </Pressable>
      </View>

      {/* FILTER BAR */}
      <View style={[styles.filterBar, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        {/* Search */}
        <View style={[styles.searchBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <Ionicons name="search-sharp" size={18} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search by title, village, or Ref #..."
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {!!searchQuery && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle-sharp" size={16} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>

        {/* Status Filter */}
        <View style={styles.filterChipRow}>
          {['All', 'New', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Closed'].map((st) => (
            <Pressable
              key={st}
              onPress={() => setSelectedStatus(st)}
              style={[
                styles.filterChip,
                { backgroundColor: selectedStatus === st ? colors.primary : colors.background, borderColor: colors.border },
              ]}
            >
              <Text style={{ color: selectedStatus === st ? '#FFF' : colors.text, fontSize: 12, fontWeight: '600' }}>
                {st}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* HIGH DENSITY DATA TABLE */}
      <View style={[styles.tableCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={true}>
          <View style={{ minWidth: 960 }}>
            {/* Table Header */}
            <View style={[styles.tableHead, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
              <Text style={[styles.th, { flex: 1.2, color: colors.textSecondary }]}>REF & DATE</Text>
              <Text style={[styles.th, { flex: 2.2, color: colors.textSecondary }]}>CIVIC ISSUE TITLE</Text>
              <Text style={[styles.th, { flex: 1.5, color: colors.textSecondary }]}>VILLAGE & MANDAL</Text>
              <Text style={[styles.th, { flex: 1.2, color: colors.textSecondary }]}>SEVERITY</Text>
              <Text style={[styles.th, { flex: 1.2, color: colors.textSecondary }]}>STATUS</Text>
              <Text style={[styles.th, { flex: 1.5, color: colors.textSecondary }]}>ASSIGNED OFFICER</Text>
              <Text style={[styles.th, { width: 110, color: colors.textSecondary, textAlign: 'right' }]}>ACTIONS</Text>
            </View>

            {/* Table Body */}
            <ScrollView style={{ maxHeight: 520 }}>
              {filteredComplaints.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="folder-open-outline" size={40} color={colors.textSecondary} />
                  <Text style={{ color: colors.textSecondary, marginTop: 8 }}>No complaints matching filter criteria.</Text>
                </View>
              ) : (
                filteredComplaints.map((item) => (
                  <View key={item.id} style={[styles.tableRow, { borderBottomColor: colors.border }]}>
                    {/* Ref & Date */}
                    <View style={{ flex: 1.2 }}>
                      <Text style={[styles.refText, { color: colors.text }]}>{item.ref_number}</Text>
                      <Text style={[styles.dateText, { color: colors.textSecondary }]}>
                        {new Date(item.created_at).toLocaleDateString()}
                      </Text>
                    </View>

                    {/* Title & Category */}
                    <View style={{ flex: 2.2 }}>
                      <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={[styles.itemCat, { color: colors.primary }]}>{item.issue_category || 'General'}</Text>
                    </View>

                    {/* Village */}
                    <View style={{ flex: 1.5 }}>
                      <Text style={[styles.villageText, { color: colors.text }]}>{item.village}</Text>
                      <Text style={[styles.mandalText, { color: colors.textSecondary }]}>{item.mandal}, {item.district}</Text>
                    </View>

                    {/* Severity */}
                    <View style={{ flex: 1.2 }}>
                      <View
                        style={[
                          styles.sevBadge,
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

                    {/* Status */}
                    <View style={{ flex: 1.2 }}>
                      <View
                        style={[
                          styles.stBadge,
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

                    {/* Assigned Officer */}
                    <View style={{ flex: 1.5 }}>
                      <Text style={[styles.officerText, { color: item.assigned_officer ? colors.text : colors.textSecondary }]}>
                        {item.assigned_officer || 'Unassigned'}
                      </Text>
                    </View>

                    {/* Actions */}
                    <View style={{ width: 110, flexDirection: 'row', justifyContent: 'flex-end', gap: 6 }}>
                      <Pressable
                        onPress={() => router.push(`/admin/issues/${item.id}` as any)}
                        style={[styles.actionIconBtn, { backgroundColor: colors.background }]}
                      >
                        <Ionicons name="eye-sharp" size={16} color={colors.primary} />
                      </Pressable>
                      <Pressable
                        onPress={() => openActionModal(item)}
                        style={[styles.actionIconBtn, { backgroundColor: colors.primary }]}
                      >
                        <Ionicons name="create-sharp" size={16} color="#FFF" />
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </ScrollView>
      </View>

      {/* QUICK STATUS & ASSIGN MODAL */}
      <Modal visible={!!activeItem} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <View>
                <Text style={[styles.modalTitle, { color: colors.text }]}>Update Issue Status & Officer</Text>
                <Text style={[styles.modalSub, { color: colors.textSecondary }]}>Ref: {activeItem?.ref_number}</Text>
              </View>
              <Pressable onPress={() => setActiveItem(null)}>
                <Ionicons name="close-sharp" size={20} color={colors.text} />
              </Pressable>
            </View>

            <View style={styles.modalBody}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>WORKFLOW STATUS</Text>
              <View style={styles.statusChipGrid}>
                {(['New', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Closed'] as Complaint['status'][]).map((st) => (
                  <Pressable
                    key={st}
                    onPress={() => setNewStatus(st)}
                    style={[
                      styles.modalStChip,
                      {
                        backgroundColor: newStatus === st ? colors.primary : colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: newStatus === st ? '#FFF' : colors.text, fontSize: 12, fontWeight: '700' }}>
                      {st}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: 14 }]}>ASSIGN GOVERNMENT OFFICER</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {officers.map((off) => (
                    <Pressable
                      key={off.id}
                      onPress={() => setAssignedOfficer(off.fullName)}
                      style={[
                        styles.officerChip,
                        {
                          backgroundColor: assignedOfficer === off.fullName ? colors.primary + '20' : colors.background,
                          borderColor: assignedOfficer === off.fullName ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={{ color: assignedOfficer === off.fullName ? colors.primary : colors.text, fontSize: 12, fontWeight: '700' }}>
                        {off.fullName}
                      </Text>
                      <Text style={{ color: colors.textSecondary, fontSize: 10 }}>{off.department.split(' ')[0]}</Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>

              <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: 14 }]}>ADMIN / OFFICER REMARKS</Text>
              <TextInput
                style={[styles.remarksInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="Enter action notes, dispatch instructions, or completion remarks..."
                placeholderTextColor={colors.textSecondary}
                value={remarks}
                onChangeText={setRemarks}
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
              <Pressable onPress={() => setActiveItem(null)} style={[styles.modalBtn, { backgroundColor: colors.background }]}>
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSaveAction} disabled={saving} style={[styles.modalBtn, { backgroundColor: colors.primary }]}>
                {saving ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '700' }}>Save Changes</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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

  filterBar: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 12 },
  searchBox: { height: 40, borderWidth: 1, borderRadius: 8, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  searchInput: { flex: 1, fontSize: 13 },
  filterChipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1 },

  tableCard: { flex: 1, borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  tableHead: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  th: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  emptyBox: { padding: 40, alignItems: 'center' },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  refText: { fontSize: 12, fontWeight: '700' },
  dateText: { fontSize: 10, marginTop: 2 },
  itemTitle: { fontSize: 13, fontWeight: '700' },
  itemCat: { fontSize: 11, fontWeight: '600', marginTop: 1 },
  villageText: { fontSize: 13, fontWeight: '600' },
  mandalText: { fontSize: 11 },
  sevBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  stBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  officerText: { fontSize: 12, fontWeight: '600' },
  actionIconBtn: { width: 32, height: 32, borderRadius: 6, justifyContent: 'center', alignItems: 'center' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 520, borderRadius: 14, borderWidth: 1 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  modalSub: { fontSize: 12, marginTop: 2 },
  modalBody: { padding: 16 },
  fieldLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginBottom: 6 },
  statusChipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modalStChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  officerChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  remarksInput: { minHeight: 70, borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 13, textAlignVertical: 'top' },
  modalFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, padding: 14, borderTopWidth: 1 },
  modalBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
});
