import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  ActivityIndicator, useColorScheme, TextInput, Alert, Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/theme';
import { adminService } from '../../../services/adminService';
import { useApp } from '../../../contexts/AppContext';
import {
  useRoleGuard, getCreatableRoles, getRoleLabel, AppRole,
} from '../../../hooks/useRoleGuard';
import { supabase } from '../../../services/supabase';

// Role display info
const ROLE_INFO: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  super_admin:         { label: 'Super Admin',       color: '#7C3AED', bg: '#F3E8FF', icon: 'shield-checkmark-sharp' },
  state_authority:     { label: 'State Authority',   color: '#1D4ED8', bg: '#DBEAFE', icon: 'business-sharp' },
  district_authority:  { label: 'District Authority',color: '#0369A1', bg: '#E0F2FE', icon: 'location-sharp' },
  mandal_authority:    { label: 'Mandal Authority',  color: '#059669', bg: '#D1FAE5', icon: 'home-sharp' },
  field_worker:        { label: 'Field Worker',      color: '#D97706', bg: '#FEF3C7', icon: 'person-sharp' },
  citizen:             { label: 'Citizen',           color: '#6B7280', bg: '#F3F4F6', icon: 'people-sharp' },
};

export default function AdminManagementScreen() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const { profile } = useApp();
  const { role, jurisdiction, isAllowed } = useRoleGuard([
    'super_admin', 'state_authority', 'district_authority', 'mandal_authority',
  ]);

  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [adding, setAdding] = useState(false);

  // New user form state
  const [newUser, setNewUser] = useState({
    full_name: '',
    email: '',
    role: '' as AppRole | '',
    state: jurisdiction.state || '',
    district: jurisdiction.district || '',
    mandal: jurisdiction.mandal || '',
    village: '',
  });

  const creatableRoles = getCreatableRoles(role as AppRole);

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('profiles')
        .select('id, full_name, email, account_type, role, state, district, mandal, village, is_active, created_at')
        .neq('role', 'citizen')
        .order('created_at', { ascending: false });

      // Jurisdiction filtering — each role only sees users they can manage
      if (role === 'state_authority' && jurisdiction.state) {
        query = query.eq('state', jurisdiction.state);
      } else if (role === 'district_authority' && jurisdiction.district) {
        query = query.eq('district', jurisdiction.district);
      } else if (role === 'mandal_authority' && jurisdiction.mandal) {
        query = query.eq('mandal', jurisdiction.mandal);
      }

      const { data, error } = await query;
      if (!error && data) {
        setUsers(data);
      } else {
        // Fallback: empty list if Supabase not configured
        setUsers([]);
      }
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async () => {
    if (!newUser.full_name.trim() || !newUser.email.trim() || !newUser.role) {
      Alert.alert('Missing Fields', 'Please fill in Name, Email, and Role.');
      return;
    }

    // Validate jurisdiction — creator cannot assign outside their own jurisdiction
    if (role === 'state_authority' && newUser.state !== jurisdiction.state) {
      Alert.alert('Jurisdiction Error', 'You can only add users within your state.');
      return;
    }
    if (role === 'district_authority' && newUser.district !== jurisdiction.district) {
      Alert.alert('Jurisdiction Error', 'You can only add users within your district.');
      return;
    }

    setAdding(true);
    try {
      const accountType = newUser.role === 'field_worker' ? 'field_worker' : 'admin';
      const { error } = await supabase.from('profiles').insert({
        full_name: newUser.full_name.trim(),
        email: newUser.email.trim().toLowerCase(),
        account_type: accountType,
        role: newUser.role,
        state: newUser.state || jurisdiction.state || null,
        district: newUser.district || jurisdiction.district || null,
        mandal: newUser.mandal || jurisdiction.mandal || null,
        village: newUser.village || null,
        is_active: true,
        created_by: (profile as any)?.id || null,
      });

      if (error) {
        Alert.alert('Error', error.message || 'Failed to create user.');
      } else {
        Alert.alert('Success', `${getRoleLabel(newUser.role as AppRole)} account created for ${newUser.email}`);
        setShowAddModal(false);
        setNewUser({
          full_name: '', email: '', role: '',
          state: jurisdiction.state || '',
          district: jurisdiction.district || '',
          mandal: jurisdiction.mandal || '',
          village: '',
        });
        await loadUsers();
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Unexpected error.');
    } finally {
      setAdding(false);
    }
  };

  const filteredUsers = users.filter(u =>
    u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.role?.toLowerCase().includes(search.toLowerCase())
  );

  if (!isAllowed) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Ionicons name="lock-closed-sharp" size={48} color="#EF4444" />
        <Text style={[styles.accessDenied, { color: colors.text }]}>Access Denied</Text>
        <Text style={[styles.accessSub, { color: colors.textSecondary }]}>
          You do not have permission to manage users.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Authority Management</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            {getRoleLabel(role as AppRole)} • {jurisdiction.district || jurisdiction.state || 'All Jurisdictions'}
          </Text>
        </View>
        {creatableRoles.length > 0 && (
          <Pressable
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={() => setShowAddModal(true)}
          >
            <Ionicons name="person-add-sharp" size={16} color="#FFF" />
            <Text style={styles.addBtnText}>Add Authority</Text>
          </Pressable>
        )}
      </View>

      {/* What this role can create — info banner */}
      {creatableRoles.length > 0 && (
        <View style={[styles.canCreateBanner, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={[styles.canCreateTitle, { color: colors.textSecondary }]}>You can create:</Text>
          <View style={styles.canCreatePills}>
            {creatableRoles.map(r => (
              <View key={r} style={[styles.pill, { backgroundColor: ROLE_INFO[r]?.bg || '#F3F4F6' }]}>
                <Ionicons name={(ROLE_INFO[r]?.icon || 'person-sharp') as any} size={12} color={ROLE_INFO[r]?.color || '#374151'} />
                <Text style={[styles.pillText, { color: ROLE_INFO[r]?.color || '#374151' }]}>
                  {getRoleLabel(r)}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Search */}
      <View style={[styles.searchRow, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        <Ionicons name="search-outline" size={16} color={colors.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Search by name, email or role..."
          placeholderTextColor={colors.textSecondary}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Users List */}
      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
      ) : filteredUsers.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="people-outline" size={48} color={colors.textSecondary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No authority accounts found.</Text>
          <Text style={[styles.emptyHint, { color: colors.textSecondary }]}>
            Click "Add Authority" to create the first account.
          </Text>
        </View>
      ) : (
        filteredUsers.map(u => {
          const info = ROLE_INFO[u.role] || ROLE_INFO['citizen'];
          return (
            <View key={u.id} style={[styles.userCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <View style={[styles.userIconBox, { backgroundColor: info.bg }]}>
                <Ionicons name={info.icon as any} size={22} color={info.color} />
              </View>
              <View style={styles.userMeta}>
                <Text style={[styles.userName, { color: colors.text }]}>{u.full_name || 'Unknown'}</Text>
                <Text style={[styles.userEmail, { color: colors.textSecondary }]}>{u.email}</Text>
                <Text style={[styles.userJuris, { color: colors.textSecondary }]}>
                  {[u.mandal, u.district, u.state].filter(Boolean).join(', ') || 'All Jurisdictions'}
                </Text>
              </View>
              <View style={styles.userRight}>
                <View style={[styles.roleBadge, { backgroundColor: info.bg }]}>
                  <Text style={[styles.roleBadgeText, { color: info.color }]}>{info.label}</Text>
                </View>
                <View style={[styles.statusDot, { backgroundColor: u.is_active ? '#10B981' : '#EF4444' }]} />
              </View>
            </View>
          );
        })
      )}

      {/* Add User Modal */}
      <Modal visible={showAddModal} animationType="slide" presentationStyle="formSheet">
        <ScrollView contentContainerStyle={[styles.modalScroll, { backgroundColor: colors.background }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Add New Authority</Text>
            <Pressable onPress={() => setShowAddModal(false)}>
              <Ionicons name="close-sharp" size={24} color={colors.text} />
            </Pressable>
          </View>

          {/* Role selector — only shows roles this authority CAN create */}
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Role *</Text>
          <View style={styles.rolePicker}>
            {creatableRoles.map(r => (
              <Pressable
                key={r}
                onPress={() => setNewUser(prev => ({ ...prev, role: r }))}
                style={[
                  styles.rolePickerBtn,
                  { borderColor: newUser.role === r ? colors.primary : colors.border },
                  newUser.role === r && { backgroundColor: colors.primary + '15' },
                ]}
              >
                <Ionicons name={(ROLE_INFO[r]?.icon || 'person-sharp') as any} size={16} color={newUser.role === r ? colors.primary : colors.textSecondary} />
                <Text style={[styles.rolePickerText, { color: newUser.role === r ? colors.primary : colors.text }]}>
                  {getRoleLabel(r)}
                </Text>
              </Pressable>
            ))}
          </View>

          {[
            { key: 'full_name', label: 'Full Name *', placeholder: 'Enter full name', icon: 'person-outline' },
            { key: 'email', label: 'Email Address *', placeholder: 'Enter email', icon: 'mail-outline' },
          ].map(f => (
            <View key={f.key} style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{f.label}</Text>
              <View style={[styles.fieldInput, { backgroundColor: colors.inputBg || colors.cardBg, borderColor: colors.border }]}>
                <Ionicons name={f.icon as any} size={16} color={colors.textSecondary} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder={f.placeholder}
                  placeholderTextColor={colors.textSecondary}
                  value={(newUser as any)[f.key]}
                  onChangeText={v => setNewUser(prev => ({ ...prev, [f.key]: v }))}
                  autoCapitalize={f.key === 'email' ? 'none' : 'words'}
                  keyboardType={f.key === 'email' ? 'email-address' : 'default'}
                />
              </View>
            </View>
          ))}

          {/* Location fields — auto-locked by creator's jurisdiction */}
          <View style={[styles.lockBanner, { backgroundColor: '#FEF3C7', borderColor: '#F59E0B' }]}>
            <Ionicons name="lock-closed-outline" size={14} color="#D97706" />
            <Text style={styles.lockText}>
              Location is auto-restricted to your jurisdiction. You cannot assign outside your area.
            </Text>
          </View>

          {[
            { key: 'state', label: 'State', locked: role !== 'super_admin' },
            { key: 'district', label: 'District', locked: role === 'district_authority' || role === 'mandal_authority' },
            { key: 'mandal', label: 'Mandal', locked: role === 'mandal_authority' },
            { key: 'village', label: 'Village (optional)', locked: false },
          ].map(f => (
            <View key={f.key} style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                {f.label} {f.locked && '🔒'}
              </Text>
              <View style={[
                styles.fieldInput,
                { backgroundColor: f.locked ? colors.border + '40' : (colors.inputBg || colors.cardBg), borderColor: colors.border },
              ]}>
                <TextInput
                  style={[styles.input, { color: f.locked ? colors.textSecondary : colors.text }]}
                  placeholder={f.locked ? 'Auto-filled from your profile' : `Enter ${f.label.toLowerCase()}`}
                  placeholderTextColor={colors.textSecondary}
                  value={(newUser as any)[f.key]}
                  onChangeText={v => !f.locked && setNewUser(prev => ({ ...prev, [f.key]: v }))}
                  editable={!f.locked}
                />
              </View>
            </View>
          ))}

          <Pressable
            style={[styles.submitBtn, { backgroundColor: colors.primary }, adding && { opacity: 0.7 }]}
            onPress={handleAddUser}
            disabled={adding}
          >
            {adding
              ? <ActivityIndicator color="#FFF" size="small" />
              : <>
                  <Ionicons name="person-add-sharp" size={18} color="#FFF" />
                  <Text style={styles.submitBtnText}>Create Authority Account</Text>
                </>
            }
          </Pressable>

          <Text style={[styles.noteText, { color: colors.textSecondary }]}>
            ⚠️ The new user will receive an invitation email to set their PIN. A default PIN of 1234 is assigned for development.
          </Text>
        </ScrollView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, gap: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  accessDenied: { fontSize: 22, fontWeight: '800' },
  accessSub: { fontSize: 14, textAlign: 'center' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { fontSize: 22, fontWeight: '800' },
  sub: { fontSize: 13, marginTop: 2 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  canCreateBanner: { borderWidth: 1, borderRadius: 12, padding: 14 },
  canCreateTitle: { fontSize: 11, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase' },
  canCreatePills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  pillText: { fontSize: 12, fontWeight: '700' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  searchInput: { flex: 1, fontSize: 14 },
  emptyBox: { alignItems: 'center', paddingVertical: 40, gap: 8 },
  emptyText: { fontSize: 16, fontWeight: '600' },
  emptyHint: { fontSize: 13, textAlign: 'center' },
  userCard: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderRadius: 12, padding: 16 },
  userIconBox: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  userMeta: { flex: 1 },
  userName: { fontSize: 15, fontWeight: '700' },
  userEmail: { fontSize: 12, marginTop: 2 },
  userJuris: { fontSize: 11, marginTop: 2 },
  userRight: { alignItems: 'flex-end', gap: 6 },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  roleBadgeText: { fontSize: 11, fontWeight: '700' },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  // Modal
  modalScroll: { padding: 24, gap: 14 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 20, fontWeight: '800' },
  rolePicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
  rolePickerBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1.5 },
  rolePickerText: { fontSize: 13, fontWeight: '600' },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  fieldInput: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  input: { flex: 1, fontSize: 14 },
  lockBanner: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderWidth: 1, borderRadius: 10, padding: 12 },
  lockText: { fontSize: 12, flex: 1, color: '#92400E' },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12, paddingVertical: 14, marginTop: 8 },
  submitBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  noteText: { fontSize: 12, textAlign: 'center', lineHeight: 18 },
});
