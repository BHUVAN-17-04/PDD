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
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/theme';
import { adminService, GovernmentOfficer } from '../../../services/adminService';

export default function OfficerManagementScreen() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [officers, setOfficers] = useState<GovernmentOfficer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Add Officer Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('Roads & Buildings Department');
  const [mandal, setMandal] = useState('Medikonduru');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadOfficers();
  }, []);

  const loadOfficers = async () => {
    setLoading(true);
    const data = await adminService.getOfficers();
    setOfficers(data);
    setLoading(false);
  };

  const handleAddOfficer = async () => {
    if (!fullName.trim() || !email.trim()) {
      alert('Please enter Officer Full Name and Email address.');
      return;
    }
    setSaving(true);
    await adminService.addOfficer({
      fullName,
      email,
      phone: phone || '+91 94400 00000',
      department,
      state: 'Andhra Pradesh',
      district: 'Guntur',
      mandal,
      status: 'Active',
    });
    setSaving(false);
    setShowAddModal(false);
    setFullName('');
    setEmail('');
    setPhone('');
    loadOfficers();
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to remove this officer from the roster?')) {
      await adminService.deleteOfficer(id);
      loadOfficers();
    }
  };

  const filtered = officers.filter(
    (o) =>
      o.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.mandal.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.textSecondary, marginTop: 10 }}>Loading Officers Roster...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Government Officers Roster</Text>
          <Text style={[styles.subTitle, { color: colors.textSecondary }]}>
            Manage department officers, assign geographical areas, and track resolution metrics ({officers.length} officers enrolled)
          </Text>
        </View>

        <Pressable onPress={() => setShowAddModal(true)} style={[styles.addBtn, { backgroundColor: colors.primary }]}>
          <Ionicons name="person-add-sharp" size={16} color="#FFF" />
          <Text style={styles.addBtnText}>Enroll New Officer</Text>
        </Pressable>
      </View>

      {/* SEARCH BAR */}
      <View style={[styles.searchBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        <Ionicons name="search-sharp" size={18} color={colors.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Search by officer name, department, or mandal..."
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* OFFICERS GRID CARDS */}
      <ScrollView contentContainerStyle={styles.cardsGrid} showsVerticalScrollIndicator={false}>
        {filtered.map((off) => (
          <View key={off.id} style={[styles.officerCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <View style={styles.cardTop}>
              <View style={[styles.avatarBox, { backgroundColor: colors.primary + '18' }]}>
                <Ionicons name="person-sharp" size={24} color={colors.primary} />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: colors.text }]}>{off.fullName}</Text>
                <Text style={[styles.dept, { color: colors.primary }]}>{off.department}</Text>
                <Text style={[styles.area, { color: colors.textSecondary }]}>
                  📍 {off.mandal}, {off.district}
                </Text>
              </View>

              <Pressable onPress={() => handleDelete(off.id)} style={styles.trashBtn}>
                <Ionicons name="trash-outline" size={16} color="#EF4444" />
              </Pressable>
            </View>

            {/* Performance Stats */}
            <View style={[styles.statsRow, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={styles.statCol}>
                <Text style={[styles.statVal, { color: '#2563EB' }]}>{off.assignedCasesCount}</Text>
                <Text style={styles.statLbl}>ASSIGNED</Text>
              </View>

              <View style={styles.statCol}>
                <Text style={[styles.statVal, { color: '#059669' }]}>{off.completedCasesCount}</Text>
                <Text style={styles.statLbl}>RESOLVED</Text>
              </View>

              <View style={styles.statCol}>
                <Text style={[styles.statVal, { color: '#D97706' }]}>⭐ {off.performanceRating}</Text>
                <Text style={styles.statLbl}>RATING</Text>
              </View>
            </View>

            {/* Contact info */}
            <View style={styles.contactRow}>
              <Text style={{ fontSize: 11, color: colors.textSecondary }}>📧 {off.email}</Text>
              <Text style={{ fontSize: 11, color: colors.textSecondary }}>📞 {off.phone}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* ADD OFFICER MODAL */}
      <Modal visible={showAddModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Enroll New Government Officer</Text>
              <Pressable onPress={() => setShowAddModal(false)}>
                <Ionicons name="close-sharp" size={20} color={colors.text} />
              </Pressable>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>FULL NAME *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="e.g. K. Venkateswara Rao"
                placeholderTextColor={colors.textSecondary}
                value={fullName}
                onChangeText={setFullName}
              />

              <Text style={[styles.inputLabel, { marginTop: 10 }]}>OFFICIAL EMAIL *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="officer@grammapp.gov.in"
                placeholderTextColor={colors.textSecondary}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
              />

              <Text style={[styles.inputLabel, { marginTop: 10 }]}>PHONE NUMBER</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="+91 94400 00000"
                placeholderTextColor={colors.textSecondary}
                value={phone}
                onChangeText={setPhone}
              />

              <Text style={[styles.inputLabel, { marginTop: 10 }]}>DEPARTMENT</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="e.g. Roads & Buildings Department"
                placeholderTextColor={colors.textSecondary}
                value={department}
                onChangeText={setDepartment}
              />

              <Text style={[styles.inputLabel, { marginTop: 10 }]}>ASSIGNED MANDAL / TALUK</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="e.g. Medikonduru"
                placeholderTextColor={colors.textSecondary}
                value={mandal}
                onChangeText={setMandal}
              />
            </View>

            <View style={[styles.modalFooter, { borderTopColor: colors.border }]}>
              <Pressable onPress={() => setShowAddModal(false)} style={[styles.btn, { backgroundColor: colors.background }]}>
                <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleAddOfficer} disabled={saving} style={[styles.btn, { backgroundColor: colors.primary }]}>
                {saving ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '700' }}>Enroll Officer</Text>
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
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
  addBtnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },

  searchBox: { height: 42, borderWidth: 1, borderRadius: 8, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  searchInput: { flex: 1, fontSize: 13 },

  cardsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  officerCard: { flex: 1, minWidth: 320, borderWidth: 1, borderRadius: 12, padding: 16 },
  cardTop: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  avatarBox: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  name: { fontSize: 15, fontWeight: '800' },
  dept: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  area: { fontSize: 11, marginTop: 2 },
  trashBtn: { padding: 4 },

  statsRow: { flexDirection: 'row', borderWidth: 1, borderRadius: 8, marginVertical: 12, paddingVertical: 8 },
  statCol: { flex: 1, alignItems: 'center' },
  statVal: { fontSize: 16, fontWeight: '800' },
  statLbl: { fontSize: 9, fontWeight: '700', color: '#6B7280', marginTop: 1 },

  contactRow: { flexDirection: 'row', justifyContent: 'space-between' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 460, borderRadius: 14, borderWidth: 1 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
  modalTitle: { fontSize: 16, fontWeight: '800' },
  modalBody: { padding: 16 },
  inputLabel: { fontSize: 10, fontWeight: '800', color: '#6B7280', marginBottom: 4 },
  input: { height: 42, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, fontSize: 13 },
  modalFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, padding: 14, borderTopWidth: 1 },
  btn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 },
});
