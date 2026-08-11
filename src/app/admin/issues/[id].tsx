import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  ActivityIndicator,
  useColorScheme,
  TextInput,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/theme';
import { Complaint, complaintService } from '../../../services/complaintService';
import { adminService, GovernmentOfficer } from '../../../services/adminService';
import * as ImagePicker from 'expo-image-picker';

export default function DetailedComplaintInspectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [officers, setOfficers] = useState<GovernmentOfficer[]>([]);
  const [loading, setLoading] = useState(true);

  const [status, setStatus] = useState<Complaint['status']>('Assigned');
  const [officerName, setOfficerName] = useState('');
  const [remarks, setRemarks] = useState('');
  const [repairPhoto, setRepairPhoto] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadComplaint();
  }, [id]);

  const loadComplaint = async () => {
    if (!id) return;
    setLoading(true);
    const item = await complaintService.getComplaintById(id);
    const offs = await adminService.getOfficers();
    setComplaint(item);
    setOfficers(offs);
    if (item) {
      setStatus(item.status || 'Assigned');
      setOfficerName(item.assigned_officer || offs[0]?.fullName || '');
      setRemarks(item.admin_remarks || '');
      setRepairPhoto(item.repair_photo_url || '');
    }
    setLoading(false);
  };

  const pickRepairPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      alert('Photo library permissions are required to upload repair completion photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (!result.canceled && result.assets) {
      setRepairPhoto(result.assets[0].uri);
    }
  };

  const handleSaveInspection = async () => {
    if (!complaint) return;
    setSaving(true);
    await adminService.updateComplaintStatus(
      complaint.id,
      status,
      remarks,
      officerName,
      repairPhoto
    );
    setSaving(false);
    alert('Complaint status & officer details updated successfully!');
    loadComplaint();
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.textSecondary, marginTop: 10 }}>Loading Complaint Details...</Text>
      </View>
    );
  }

  if (!complaint) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
        <Text style={{ color: colors.text, fontSize: 16, marginTop: 10 }}>Complaint Not Found</Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 14 }}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>← Return to Issue List</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      {/* Top Breadcrumb & Action Bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back-sharp" size={20} color={colors.text} />
          <Text style={[styles.backText, { color: colors.text }]}>Back to Issues</Text>
        </Pressable>
        <View style={styles.topBarRight}>
          <Text style={[styles.refHeader, { color: colors.textSecondary }]}>REF: {complaint.ref_number}</Text>
        </View>
      </View>

      {/* ISSUE TITLE BANNER */}
      <View style={[styles.bannerCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
        <View style={{ flex: 1 }}>
          <View style={styles.badgeRow}>
            <View
              style={[
                styles.sevBadge,
                {
                  backgroundColor:
                    complaint.severity === 'Critical'
                      ? '#FEE2E2'
                      : complaint.severity === 'High'
                      ? '#FFEDD5'
                      : '#E0E7FF',
                },
              ]}
            >
              <Text
                style={{
                  color:
                    complaint.severity === 'Critical'
                      ? '#DC2626'
                      : complaint.severity === 'High'
                      ? '#D97706'
                      : '#4338CA',
                  fontSize: 11,
                  fontWeight: '800',
                }}
              >
                {complaint.severity || 'Medium'} SEVERITY
              </Text>
            </View>

            <View
              style={[
                styles.stBadge,
                {
                  backgroundColor:
                    complaint.status === 'Resolved' || complaint.status === 'Closed'
                      ? '#D1FAE5'
                      : complaint.status === 'In Progress' || complaint.status === 'Assigned'
                      ? '#DBEAFE'
                      : '#FEF3C7',
                },
              ]}
            >
              <Text
                style={{
                  color:
                    complaint.status === 'Resolved' || complaint.status === 'Closed'
                      ? '#059669'
                      : complaint.status === 'In Progress' || complaint.status === 'Assigned'
                      ? '#2563EB'
                      : '#D97706',
                  fontSize: 11,
                  fontWeight: '800',
                }}
              >
                STATUS: {complaint.status}
              </Text>
            </View>
          </View>

          <Text style={[styles.title, { color: colors.text }]}>{complaint.title}</Text>
          <Text style={[styles.locationMeta, { color: colors.textSecondary }]}>
            📍 {complaint.village}, {complaint.mandal}, {complaint.district}, {complaint.state} • Logged on {new Date(complaint.created_at).toLocaleString()}
          </Text>
        </View>
      </View>

      <View style={styles.grid2Col}>
        {/* LEFT COLUMN: EVIDENCE & AI ANALYSIS */}
        <View style={styles.leftCol}>
          {/* PHOTO EVIDENCE */}
          <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="camera-sharp" size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Photo Evidence Submitted by Citizen</Text>
            </View>

            {complaint.media_url ? (
              <Image source={{ uri: complaint.media_url }} style={styles.evidenceImage} resizeMode="cover" />
            ) : (
              <View style={styles.noPhotoBox}>
                <Ionicons name="image-outline" size={36} color={colors.textSecondary} />
                <Text style={{ color: colors.textSecondary, marginTop: 6 }}>No photo attached</Text>
              </View>
            )}

            <Text style={[styles.descText, { color: colors.text }]}>{complaint.description}</Text>
          </View>

          {/* AI VISION ANALYSIS BREAKDOWN */}
          {complaint.ai_result && (
            <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <View style={styles.cardHeader}>
                <Ionicons name="sparkles-sharp" size={18} color="#8B5CF6" />
                <Text style={[styles.cardTitle, { color: colors.text }]}>Multimodal AI Vision Classification</Text>
              </View>

              <View style={styles.aiGrid}>
                <View style={styles.aiItem}>
                  <Text style={styles.aiLabel}>ISSUE CATEGORY</Text>
                  <Text style={[styles.aiValue, { color: colors.primary }]}>{complaint.ai_result.issue_category}</Text>
                </View>
                <View style={styles.aiItem}>
                  <Text style={styles.aiLabel}>CONFIDENCE SCORE</Text>
                  <Text style={[styles.aiValue, { color: '#059669' }]}>{complaint.ai_result.confidence_score}%</Text>
                </View>
                <View style={styles.aiItem}>
                  <Text style={styles.aiLabel}>RECOMMENDED AUTHORITY</Text>
                  <Text style={[styles.aiValue, { color: colors.text }]}>{complaint.ai_result.recommended_authority}</Text>
                </View>
              </View>

              {complaint.ai_result.visible_objects && complaint.ai_result.visible_objects.length > 0 && (
                <View style={{ marginTop: 12 }}>
                  <Text style={styles.aiLabel}>IDENTIFIED OBJECTS</Text>
                  <View style={styles.chipWrap}>
                    {complaint.ai_result.visible_objects.map((obj: string, i: number) => (
                      <View key={i} style={[styles.chip, { backgroundColor: colors.background }]}>
                        <Text style={{ color: colors.text, fontSize: 11 }}>• {obj}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {complaint.ai_result.possible_risks && complaint.ai_result.possible_risks.length > 0 && (
                <View style={{ marginTop: 12 }}>
                  <Text style={styles.aiLabel}>COMMUNITY & HEALTH RISKS</Text>
                  {complaint.ai_result.possible_risks.map((risk: string, i: number) => (
                    <Text key={i} style={{ color: '#DC2626', fontSize: 12, marginTop: 2 }}>
                      ⚠️ {risk}
                    </Text>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* AUDIO TRANSCRIPTION */}
          {complaint.voice_transcript && (
            <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <View style={styles.cardHeader}>
                <Ionicons name="mic-sharp" size={18} color="#06B6D4" />
                <Text style={[styles.cardTitle, { color: colors.text }]}>Speech-to-Text Voice Recording Transcript</Text>
              </View>
              <View style={[styles.transcriptBox, { backgroundColor: colors.background }]}>
                <Text style={{ color: colors.text, fontSize: 13, fontStyle: 'italic' }}>
                  "{complaint.voice_transcript}"
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* RIGHT COLUMN: ACTION & DISPATCH CONTROL PANEL */}
        <View style={styles.rightCol}>
          {/* STATUS UPDATE & ASSIGNMENT PANEL */}
          <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.primary + '40' }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="construct-sharp" size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Admin Action & Officer Dispatch</Text>
            </View>

            <Text style={styles.formLabel}>UPDATE WORKFLOW STATUS</Text>
            <View style={styles.statusWrap}>
              {(['New', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Closed'] as Complaint['status'][]).map((st) => (
                <Pressable
                  key={st}
                  onPress={() => setStatus(st)}
                  style={[
                    styles.stOption,
                    {
                      backgroundColor: status === st ? colors.primary : colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: status === st ? '#FFF' : colors.text, fontSize: 11, fontWeight: '700' }}>
                    {st}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.formLabel, { marginTop: 14 }]}>ASSIGN GOVERNMENT OFFICER</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {officers.map((off) => (
                  <Pressable
                    key={off.id}
                    onPress={() => setOfficerName(off.fullName)}
                    style={[
                      styles.offChip,
                      {
                        backgroundColor: officerName === off.fullName ? colors.primary + '20' : colors.background,
                        borderColor: officerName === off.fullName ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: officerName === off.fullName ? colors.primary : colors.text, fontSize: 11, fontWeight: '700' }}>
                      {off.fullName}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            <Text style={[styles.formLabel, { marginTop: 14 }]}>OFFICER / ACTION REMARKS</Text>
            <TextInput
              style={[styles.remarksInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
              placeholder="Enter dispatch notes or inspection findings..."
              placeholderTextColor={colors.textSecondary}
              value={remarks}
              onChangeText={setRemarks}
              multiline
              numberOfLines={3}
            />

            <Text style={[styles.formLabel, { marginTop: 14 }]}>REPAIR COMPLETION PHOTO</Text>
            {repairPhoto ? (
              <View style={styles.repairPhotoPreview}>
                <Image source={{ uri: repairPhoto }} style={styles.repairImg} />
                <Pressable onPress={() => setRepairPhoto('')} style={styles.removeImgBtn}>
                  <Ionicons name="trash-sharp" size={14} color="#FFF" />
                </Pressable>
              </View>
            ) : (
              <Pressable onPress={pickRepairPhoto} style={[styles.uploadPhotoBtn, { borderColor: colors.border }]}>
                <Ionicons name="cloud-upload-outline" size={20} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>Upload Repair Completion Photo</Text>
              </Pressable>
            )}

            <Pressable
              onPress={handleSaveInspection}
              disabled={saving}
              style={[styles.saveBtn, { backgroundColor: colors.primary }, saving && { opacity: 0.7 }]}
            >
              {saving ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <>
                  <Ionicons name="checkmark-done-sharp" size={18} color="#FFF" />
                  <Text style={styles.saveBtnText}>Save Status & Dispatch Officer</Text>
                </>
              )}
            </Pressable>
          </View>

          {/* CITIZEN INFORMATION */}
          <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="person-sharp" size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Reporting Citizen Details</Text>
            </View>

            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>NAME:</Text>
              <Text style={[styles.metaVal, { color: colors.text }]}>{complaint.user_name || 'Village Resident'}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>LOCATION:</Text>
              <Text style={[styles.metaVal, { color: colors.text }]}>
                {complaint.village}, {complaint.mandal}, {complaint.district}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>GPS COORDS:</Text>
              <Text style={[styles.metaVal, { color: colors.primary }]}>
                {complaint.latitude?.toFixed(4)}, {complaint.longitude?.toFixed(4)}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { gap: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backText: { fontSize: 13, fontWeight: '700' },
  topBarRight: { alignItems: 'flex-end' },
  refHeader: { fontSize: 12, fontWeight: '700' },

  bannerCard: { borderRadius: 12, borderWidth: 1, padding: 18 },
  badgeRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  sevBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  stBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  title: { fontSize: 20, fontWeight: '800' },
  locationMeta: { fontSize: 12, marginTop: 4 },

  grid2Col: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  leftCol: { flex: 1.2, minWidth: 320, gap: 16 },
  rightCol: { flex: 1, minWidth: 300, gap: 16 },

  card: { borderRadius: 12, borderWidth: 1, padding: 16 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  cardTitle: { fontSize: 14, fontWeight: '800' },
  evidenceImage: { width: '100%', height: 260, borderRadius: 8, marginBottom: 12 },
  noPhotoBox: { height: 140, borderRadius: 8, borderStyle: 'dashed', borderWidth: 1, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  descText: { fontSize: 14, lineHeight: 20 },

  aiGrid: { flexDirection: 'row', gap: 12 },
  aiItem: { flex: 1 },
  aiLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5, color: '#6B7280', marginBottom: 2 },
  aiValue: { fontSize: 13, fontWeight: '800' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  chip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  transcriptBox: { padding: 12, borderRadius: 8 },

  formLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5, color: '#6B7280', marginBottom: 6 },
  statusWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  stOption: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, borderWidth: 1 },
  offChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, borderWidth: 1 },
  remarksInput: { minHeight: 64, borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 13, textAlignVertical: 'top' },
  uploadPhotoBtn: { height: 44, borderStyle: 'dashed', borderWidth: 1, borderRadius: 8, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 4 },
  repairPhotoPreview: { height: 120, borderRadius: 8, overflow: 'hidden', marginTop: 4, position: 'relative' },
  repairImg: { width: '100%', height: '100%' },
  removeImgBtn: { position: 'absolute', top: 6, right: 6, backgroundColor: '#EF4444', padding: 6, borderRadius: 4 },
  saveBtn: { height: 46, borderRadius: 8, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 16 },
  saveBtnText: { color: '#FFF', fontSize: 14, fontWeight: '700' },

  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 },
  metaLabel: { fontSize: 11, fontWeight: '700', color: '#6B7280' },
  metaVal: { fontSize: 12, fontWeight: '600' },
});
