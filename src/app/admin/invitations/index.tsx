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
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/theme';
import { adminService, AdminUser, AdminInvitation, AdminRole } from '../../../services/adminService';

export default function AdminInvitationsScreen() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [currentAdmin, setCurrentAdmin] = useState<AdminUser | null>(null);
  const [invitations, setInvitations] = useState<AdminInvitation[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [designation, setDesignation] = useState('');
  const [departmentId, setDepartmentId] = useState('Panchayat Raj & Rural Development');
  const [selectedRole, setSelectedRole] = useState<AdminRole>('Mandal Admin');
  const [stateId, setStateId] = useState('Andhra Pradesh');
  const [districtId, setDistrictId] = useState('Guntur');
  const [mandalId, setMandalId] = useState('Medikonduru');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdLink, setCreatedLink] = useState('');

  useEffect(() => {
    adminService.getCurrentAdmin().then((adm) => {
      setCurrentAdmin(adm);
      if (adm) {
        if (adm.state) setStateId(adm.state);
        if (adm.district) setDistrictId(adm.district);
        if (adm.mandal) setMandalId(adm.mandal);

        const roleLower = adm.role.toLowerCase();
        if (roleLower.includes('super')) setSelectedRole('State Admin');
        else if (roleLower.includes('state')) setSelectedRole('District Admin');
        else if (roleLower.includes('district')) setSelectedRole('Mandal Admin');
        else setSelectedRole('Department Officer');
      }
      loadInvitations();
    });
  }, []);

  const loadInvitations = async () => {
    setLoading(true);
    try {
      const data = await adminService.getAdminInvitations();
      setInvitations(data);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInvitation = async () => {
    setError('');
    setCreatedLink('');
    if (!email.trim()) {
      setError('Please enter official email address.');
      return;
    }
    if (!currentAdmin) return;

    setSubmitting(true);
    try {
      const res = await adminService.createAdminInvitation(currentAdmin, {
        email: email.trim().toLowerCase(),
        fullName: fullName.trim(),
        employeeId: employeeId.trim(),
        designation: designation.trim(),
        role: selectedRole,
        departmentId,
        stateId,
        districtId,
        mandalId,
      });

      setSubmitting(false);
      if (res.success && res.invitationLink) {
        setCreatedLink(res.invitationLink);
        loadInvitations();
      } else {
        setError(res.error || 'Failed to create invitation.');
      }
    } catch (e: any) {
      setSubmitting(false);
      setError(e?.message || 'Error creating invitation.');
    }
  };

  const handleRevoke = async (id: string) => {
    if (!currentAdmin) return;
    if (confirm('Are you sure you want to revoke this officer invitation?')) {
      await adminService.revokeAdminInvitation(id, currentAdmin.email);
      loadInvitations();
    }
  };

  const allowedRoles = (): AdminRole[] => {
    const roleLower = (currentAdmin?.role || '').toLowerCase();
    if (roleLower.includes('super')) {
      return ['State Admin', 'District Admin', 'Mandal Admin', 'Department Officer', 'Verification Officer'];
    }
    if (roleLower.includes('state')) {
      return ['District Admin'];
    }
    if (roleLower.includes('district')) {
      return ['Mandal Admin'];
    }
    return ['Department Officer'];
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'accepted':
        return { label: 'ACCEPTED', color: '#10B981', bg: '#D1FAE5' };
      case 'revoked':
        return { label: 'REVOKED', color: '#EF4444', bg: '#FEE2E2' };
      case 'expired':
        return { label: 'EXPIRED', color: '#6B7280', bg: '#F3F4F6' };
      default:
        return { label: 'PENDING LINK', color: '#F59E0B', bg: '#FEF3C7' };
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.pageTitle, { color: colors.text }]}>Hierarchical Admin Invitations</Text>
          <Text style={[styles.pageSub, { color: colors.textSecondary }]}>
            Create single-use, immutable invitations for subordinate administrators & local department officers.
          </Text>
        </View>

        <Pressable
          onPress={() => {
            setError('');
            setCreatedLink('');
            setCreateModalOpen(true);
          }}
          style={[styles.btnPrimary, { backgroundColor: colors.primary }]}
        >
          <Ionicons name="add-circle-sharp" size={18} color="#FFF" />
          <Text style={styles.btnPrimaryText}>Create Official Invitation</Text>
        </Pressable>
      </View>

      {/* Invitations Table */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : invitations.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Ionicons name="mail-open-outline" size={48} color={colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No Invitations Issued Yet</Text>
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
            Use the button above to issue an official administrative invitation with predefined role and jurisdiction.
          </Text>
        </View>
      ) : (
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          <View style={[styles.tableCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <View style={[styles.tr, styles.thRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.th, { flex: 2, color: colors.textSecondary }]}>INVITED OFFICER EMAIL</Text>
              <Text style={[styles.th, { flex: 1.5, color: colors.textSecondary }]}>ROLE</Text>
              <Text style={[styles.th, { flex: 2, color: colors.textSecondary }]}>DEFINED JURISDICTION</Text>
              <Text style={[styles.th, { flex: 1.8, color: colors.textSecondary }]}>INVITER</Text>
              <Text style={[styles.th, { flex: 1, color: colors.textSecondary }]}>STATUS</Text>
              <Text style={[styles.th, { flex: 1.5, textAlign: 'right', color: colors.textSecondary }]}>ACTIONS</Text>
            </View>

            {invitations.map((inv) => {
              const badge = getStatusBadge(inv.status);
              return (
                <View key={inv.id} style={[styles.tr, { borderBottomColor: colors.border }]}>
                  <View style={{ flex: 2 }}>
                    <Text style={[styles.tdMain, { color: colors.text }]}>{inv.email}</Text>
                    {!!inv.full_name && <Text style={[styles.tdSub, { color: colors.textSecondary }]}>{inv.full_name}</Text>}
                  </View>

                  <View style={{ flex: 1.5 }}>
                    <View style={[styles.roleBadge, { backgroundColor: colors.primary + '18' }]}>
                      <Ionicons name="shield-checkmark" size={12} color={colors.primary} />
                      <Text style={[styles.roleBadgeText, { color: colors.primary }]}>{inv.role}</Text>
                    </View>
                  </View>

                  <View style={{ flex: 2 }}>
                    <Text style={[styles.tdMain, { color: colors.text }]}>
                      {inv.mandal_id ? `${inv.mandal_id}, ` : ''}{inv.district_id ? `${inv.district_id}, ` : ''}{inv.state_id}
                    </Text>
                  </View>

                  <View style={{ flex: 1.8 }}>
                    <Text style={[styles.tdSub, { color: colors.text }]}>{inv.created_by_email}</Text>
                    <Text style={[styles.tdSub, { color: colors.textSecondary }]}>{new Date(inv.created_at).toLocaleDateString()}</Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text>
                    </View>
                  </View>

                  <View style={{ flex: 1.5, flexDirection: 'row', justifyContent: 'flex-end', gap: 6 }}>
                    {inv.status === 'pending' && (
                      <Pressable
                        onPress={() => handleRevoke(inv.id)}
                        style={[styles.actionBtn, { backgroundColor: '#EF4444' }]}
                      >
                        <Text style={styles.actionBtnText}>Revoke</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}

      {/* Create Invitation Modal */}
      <Modal visible={createModalOpen} transparent animationType="fade" onRequestClose={() => setCreateModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Issue Official Admin Invitation</Text>
              <Pressable onPress={() => setCreateModalOpen(false)}>
                <Ionicons name="close-sharp" size={20} color={colors.text} />
              </Pressable>
            </View>

            {createdLink ? (
              <View style={styles.linkCreatedBox}>
                <Ionicons name="checkmark-circle-sharp" size={48} color="#10B981" />
                <Text style={[styles.linkTitle, { color: colors.text }]}>Invitation Link Generated!</Text>
                <Text style={[styles.linkSub, { color: colors.textSecondary }]}>
                  Copy and send this single-use invitation link to <Text style={{ fontWeight: '700' }}>{email}</Text>:
                </Text>
                <TextInput
                  style={[styles.linkInput, { backgroundColor: colors.background, color: colors.primary }]}
                  value={createdLink}
                  editable={false}
                  selectTextOnFocus
                />
                <Pressable onPress={() => setCreateModalOpen(false)} style={[styles.btnPrimary, { backgroundColor: colors.primary, width: '100%', marginTop: 16 }]}>
                  <Text style={styles.btnPrimaryText}>Done</Text>
                </Pressable>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 420 }}>
                {!!error && (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle-sharp" size={16} color="#EF4444" />
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}

                <View style={styles.formGroup}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>OFFICER OFFICIAL EMAIL *</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                    placeholder="officer@example.gov.in"
                    placeholderTextColor={colors.textSecondary}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.row}>
                  <View style={[styles.formGroup, { flex: 1 }]}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>OFFICER NAME (OPTIONAL)</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                      placeholder="e.g. Ravi Kumar"
                      placeholderTextColor={colors.textSecondary}
                      value={fullName}
                      onChangeText={setFullName}
                    />
                  </View>
                  <View style={[styles.formGroup, { flex: 1 }]}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>EMPLOYEE ID (OPTIONAL)</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                      placeholder="e.g. EMP12345"
                      placeholderTextColor={colors.textSecondary}
                      value={employeeId}
                      onChangeText={setEmployeeId}
                    />
                  </View>
                </View>

                {/* Role Selector */}
                <View style={styles.formGroup}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>ASSIGNED ROLE *</Text>
                  <View style={styles.rolesRow}>
                    {allowedRoles().map((r) => {
                      const sel = selectedRole === r;
                      return (
                        <Pressable
                          key={r}
                          onPress={() => setSelectedRole(r)}
                          style={[
                            styles.roleChipSelect,
                            { borderColor: sel ? colors.primary : colors.border, backgroundColor: sel ? colors.primary + '18' : colors.background },
                          ]}
                        >
                          <Ionicons name={sel ? 'radio-button-on-sharp' : 'radio-button-off-sharp'} size={14} color={sel ? colors.primary : colors.textSecondary} />
                          <Text style={[styles.roleChipSelectText, { color: sel ? colors.primary : colors.text }]}>{r}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Predefined Jurisdiction */}
                <Text style={[styles.sectionTitle, { color: colors.primary }]}>PREDEFINED IMMUTABLE JURISDICTION</Text>
                <View style={styles.row}>
                  <View style={[styles.formGroup, { flex: 1 }]}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>STATE</Text>
                    <TextInput
                      style={[styles.inputDisabled, { backgroundColor: colors.background }]}
                      value={stateId}
                      editable={currentAdmin?.role.toLowerCase().includes('super')}
                      onChangeText={setStateId}
                    />
                  </View>
                  <View style={[styles.formGroup, { flex: 1 }]}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>DISTRICT</Text>
                    <TextInput
                      style={[styles.inputDisabled, { backgroundColor: colors.background }]}
                      value={districtId}
                      editable={currentAdmin?.role.toLowerCase().includes('super') || currentAdmin?.role.toLowerCase().includes('state')}
                      onChangeText={setDistrictId}
                    />
                  </View>
                  <View style={[styles.formGroup, { flex: 1 }]}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>MANDAL</Text>
                    <TextInput
                      style={[styles.inputDisabled, { backgroundColor: colors.background }]}
                      value={mandalId}
                      editable={!currentAdmin?.role.toLowerCase().includes('mandal')}
                      onChangeText={setMandalId}
                    />
                  </View>
                </View>

                <View style={styles.modalActions}>
                  <Pressable onPress={() => setCreateModalOpen(false)} style={[styles.btnCancel, { borderColor: colors.border }]}>
                    <Text style={[styles.btnCancelText, { color: colors.text }]}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleCreateInvitation}
                    disabled={submitting}
                    style={[styles.btnPrimary, { backgroundColor: colors.primary }, submitting && { opacity: 0.7 }]}
                  >
                    {submitting ? (
                      <ActivityIndicator color="#FFF" size="small" />
                    ) : (
                      <>
                        <Ionicons name="paper-plane-sharp" size={16} color="#FFF" />
                        <Text style={styles.btnPrimaryText}>Generate & Send Invitation Link</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  pageTitle: { fontSize: 20, fontWeight: '800' },
  pageSub: { fontSize: 13, marginTop: 2 },
  btnPrimary: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, justifyContent: 'center' },
  btnPrimaryText: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyCard: { padding: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', textAlign: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '800', marginTop: 12 },
  emptySub: { fontSize: 13, textAlign: 'center', marginTop: 4 },
  tableCard: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  tr: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  thRow: { backgroundColor: 'rgba(0,0,0,0.02)' },
  th: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  tdMain: { fontSize: 13, fontWeight: '700' },
  tdSub: { fontSize: 11, marginTop: 2 },
  roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, alignSelf: 'flex-start' },
  roleBadgeText: { fontSize: 11, fontWeight: '800' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start' },
  badgeText: { fontSize: 10, fontWeight: '900', letterSpacing: 0.4 },
  actionBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  actionBtnText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 540, borderRadius: 16, borderWidth: 1, padding: 24 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  formGroup: { marginBottom: 14 },
  row: { flexDirection: 'row', gap: 12 },
  label: { fontSize: 11, fontWeight: '700', marginBottom: 6, letterSpacing: 0.4 },
  input: { height: 44, borderRadius: 8, borderWidth: 1, paddingHorizontal: 12, fontSize: 14 },
  inputDisabled: { height: 44, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)', paddingHorizontal: 12, fontSize: 13, fontWeight: '700', opacity: 0.8 },
  sectionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5, marginTop: 6, marginBottom: 10 },
  rolesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  roleChipSelect: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  roleChipSelectText: { fontSize: 12, fontWeight: '700' },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FEF2F2', padding: 10, borderRadius: 6, marginBottom: 12 },
  errorText: { color: '#EF4444', fontSize: 12, fontWeight: '600' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 16 },
  btnCancel: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, borderWidth: 1 },
  btnCancelText: { fontSize: 13, fontWeight: '600' },
  linkCreatedBox: { alignItems: 'center', paddingVertical: 10 },
  linkTitle: { fontSize: 18, fontWeight: '800', marginTop: 10 },
  linkSub: { fontSize: 13, textAlign: 'center', marginTop: 4, marginBottom: 12 },
  linkInput: { width: '100%', height: 44, borderRadius: 8, borderWidth: 1, paddingHorizontal: 12, fontSize: 13, fontWeight: '700', textAlign: 'center' },
});
