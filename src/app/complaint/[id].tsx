import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  Pressable,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  useColorScheme,
  TextInput,
  Platform,
  Linking,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '../../contexts/AppContext';
import { Colors, Spacing, Radius } from '../../constants/theme';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/InputField';
import { Ionicons } from '@expo/vector-icons';
import { t } from '../../translations/i18n';
import { complaintService, Complaint, getComplaintImageUri } from '../../services/complaintService';
import { pdfService } from '../../services/pdfService';
import { voiceAssistant } from '../../utils/voiceAssistant';

export default function ComplaintDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useApp();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  // Government Reference ID Modal State
  const [showRefIdModal, setShowRefIdModal] = useState(false);
  const [refIdInput, setRefIdInput] = useState('');

  // Resolution Confirmation Modal State
  const [showResolutionModal, setShowResolutionModal] = useState(false);
  const [reopenReasonInput, setReopenReasonInput] = useState('');
  const [reopenPhotoUri, setReopenPhotoUri] = useState<string | null>(null);

  useEffect(() => {
    loadComplaintDetails();
  }, [id]);

  const loadComplaintDetails = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await complaintService.getComplaintDetails(id);
      if (data) {
        setComplaint(data);
        if (data.government_reference_id) setRefIdInput(data.government_reference_id);
      }
    } catch (err) {
      console.warn(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!complaint || !profile) return;
    try {
      const pdf = await pdfService.generatePDF(complaint, profile);
      await pdfService.sharePDF(pdf.uri, complaint.reference_number);
    } catch (err) {
      alert('Could not download PDF.');
    }
  };

  const handleOpenGovTracking = async () => {
    const trackingUrl =
      complaint?.government_tracking_url ||
      complaint?.government_portal_url ||
      'https://pgportal.gov.in/Status';

    try {
      if (Platform.OS === 'web') {
        window.open(trackingUrl, '_blank');
      } else {
        await WebBrowser.openBrowserAsync(trackingUrl);
      }
    } catch (_) {
      Linking.openURL(trackingUrl);
    }
  };

  const handleSaveRefId = async () => {
    if (!refIdInput.trim() || !complaint) return;
    await complaintService.addGovernmentReferenceId(complaint.id, refIdInput.trim());
    setShowRefIdModal(false);
    loadComplaintDetails();
    alert('Government Reference ID saved!');
  };

  const handleConfirmResolution = async (isFixed: boolean) => {
    if (!complaint) return;
    if (!isFixed && !reopenReasonInput.trim()) {
      alert('Please explain why the issue is still not resolved.');
      return;
    }

    const res = await complaintService.confirmResolution(
      complaint.id,
      isFixed,
      reopenReasonInput.trim(),
      reopenPhotoUri || undefined
    );

    setShowResolutionModal(false);
    loadComplaintDetails();

    if (isFixed) {
      alert('Thank you! Complaint marked as Closed.');
    } else {
      alert('Complaint Reopened and flagged to concerned authorities.');
    }
  };

  const handlePickReopenPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (!res.canceled && res.assets && res.assets.length > 0) {
      setReopenPhotoUri(res.assets[0].uri);
    }
  };

  const handleVoiceReadout = () => {
    if (!complaint) return;
    if (speaking) {
      voiceAssistant.stop();
      setSpeaking(false);
    } else {
      const readoutText = `Complaint regarding ${complaint.issue_category}. Reference number is ${complaint.reference_number}. Government Reference is ${complaint.government_reference_id || 'Not added yet'}. Current status is ${complaint.status}.`;
      voiceAssistant.speak(readoutText, profile?.preferred_language);
      setSpeaking(true);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (!complaint) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.textSecondary }}>Complaint not found.</Text>
        <Button title="Go Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/complaints'))} style={{ marginTop: Spacing.two }} />
      </SafeAreaView>
    );
  }

  const imageUri = getComplaintImageUri(complaint);
  const formattedDate = new Date(complaint.created_at).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header bar */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/complaints'))}
          style={[styles.backBtn, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Complaint Tracking</Text>
        <Pressable onPress={handleVoiceReadout} style={styles.voiceReadBtn}>
          <Ionicons name={speaking ? 'volume-mute-sharp' : 'volume-medium-sharp'} size={22} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Main Card Header */}
        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Image source={{ uri: imageUri }} style={styles.complaintImage} />

          <View style={styles.cardHeaderRow}>
            <Text style={[styles.refNumber, { color: colors.primary }]}>{complaint.reference_number}</Text>
            <Badge type="status" value={complaint.status} />
          </View>

          <Text style={[styles.complaintTitle, { color: colors.text }]}>{complaint.title}</Text>

          <Text style={[styles.locationLine, { color: colors.textSecondary }]}>
            📍 {complaint.village} Village, {complaint.mandal} Mandal, {complaint.district} District
          </Text>

          {/* Government Reference ID Row */}
          <View style={[styles.govRefBox, { backgroundColor: 'rgba(59, 130, 246, 0.1)', borderColor: '#3B82F6' }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.govRefLabel, { color: colors.textSecondary }]}>Government Reference Number:</Text>
              <Text style={[styles.govRefValue, { color: '#3B82F6' }]}>
                {complaint.government_reference_id || 'Not added yet'}
              </Text>
            </View>
            <Button
              title={complaint.government_reference_id ? '✏️ Edit Ref ID' : '➕ Add Ref ID'}
              onPress={() => setShowRefIdModal(true)}
              variant="outline"
            />
          </View>

          {/* Action Buttons */}
          <View style={styles.actionRow}>
            <Button
              title="🏛️ TRACK ON OFFICIAL GOVT WEBSITE"
              onPress={handleOpenGovTracking}
              style={{ flex: 1, marginRight: Spacing.two }}
            />
            <Button title="📄 PDF" onPress={handleDownloadPdf} variant="secondary" />
          </View>
        </View>

        {/* Workflow Timeline */}
        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={[styles.cardSectionTitle, { color: colors.text }]}>📋 Complaint Timeline</Text>

          <View style={styles.timelineList}>
            <View style={styles.timelineItem}>
              <Text style={styles.timelineIcon}>✅</Text>
              <View style={styles.timelineContent}>
                <Text style={[styles.timelineTitle, { color: colors.text }]}>Complaint Created</Text>
                <Text style={[styles.timelineDate, { color: colors.textSecondary }]}>{formattedDate}</Text>
              </View>
            </View>

            <View style={styles.timelineItem}>
              <Text style={styles.timelineIcon}>✅</Text>
              <View style={styles.timelineContent}>
                <Text style={[styles.timelineTitle, { color: colors.text }]}>AI Analysis Completed</Text>
                <Text style={[styles.timelineDate, { color: colors.textSecondary }]}>{formattedDate}</Text>
              </View>
            </View>

            <View style={styles.timelineItem}>
              <Text style={styles.timelineIcon}>✅</Text>
              <View style={styles.timelineContent}>
                <Text style={[styles.timelineTitle, { color: colors.text }]}>Formal Complaint Prepared</Text>
                <Text style={[styles.timelineDate, { color: colors.textSecondary }]}>{formattedDate}</Text>
              </View>
            </View>

            <View style={styles.timelineItem}>
              <Text style={styles.timelineIcon}>
                {complaint.status === 'PORTAL_OPENED' || complaint.status === 'CITIZEN_SUBMITTED' || complaint.status === 'REFERENCE_ID_ADDED' || complaint.status === 'TRACKING' || complaint.status === 'CLOSED' || complaint.status === 'Resolved' ? '✅' : '⏳'}
              </Text>
              <View style={styles.timelineContent}>
                <Text style={[styles.timelineTitle, { color: colors.text }]}>Government Portal Opened</Text>
                <Text style={[styles.timelineDate, { color: colors.textSecondary }]}>Direct Portal Redirect</Text>
              </View>
            </View>

            <View style={styles.timelineItem}>
              <Text style={styles.timelineIcon}>
                {complaint.government_reference_id || complaint.status === 'REFERENCE_ID_ADDED' || complaint.status === 'CLOSED' ? '✅' : '⏳'}
              </Text>
              <View style={styles.timelineContent}>
                <Text style={[styles.timelineTitle, { color: colors.text }]}>Citizen Confirmed Submission</Text>
                <Text style={[styles.timelineDate, { color: colors.textSecondary }]}>Ref ID: {complaint.government_reference_id || 'Pending'}</Text>
              </View>
            </View>

            <View style={styles.timelineItem}>
              <Text style={styles.timelineIcon}>
                {complaint.status === 'CLOSED' || complaint.status === 'Resolved' ? '✅' : '🟡'}
              </Text>
              <View style={styles.timelineContent}>
                <Text style={[styles.timelineTitle, { color: colors.text }]}>Government Resolution</Text>
                <Text style={[styles.timelineDate, { color: colors.textSecondary }]}>Check official portal for updates</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Resolution Confirmation Section */}
        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={[styles.cardSectionTitle, { color: colors.text }]}>❓ Citizen Resolution Confirmation</Text>
          <Text style={[styles.cardSubtext, { color: colors.textSecondary }]}>
            Has the civic issue actually been fixed by the government department on ground?
          </Text>

          <Button
            title="🔍 VERIFY / CONFIRM RESOLUTION"
            onPress={() => setShowResolutionModal(true)}
            variant="outline"
            style={{ marginTop: Spacing.two }}
          />
        </View>

        {/* Generated Petition Letter View */}
        {complaint.generated_letter && (
          <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Text style={[styles.cardSectionTitle, { color: colors.text }]}>📜 Formal Complaint Petition Letter</Text>
            <View style={[styles.letterContainer, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <Text style={[styles.letterBodyText, { color: colors.text }]}>{complaint.generated_letter}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Edit Reference ID Modal */}
      {showRefIdModal && (
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.cardBg }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Enter Government Reference Number</Text>
            <InputField
              label="Official Grievance Reference ID"
              placeholder="e.g. GRV-458921 or SP-2026-001245"
              value={refIdInput}
              onChangeText={setRefIdInput}
            />
            <View style={styles.modalActions}>
              <Button title="Cancel" variant="outline" onPress={() => setShowRefIdModal(false)} style={{ flex: 1, marginRight: 8 }} />
              <Button title="Save Reference ID" onPress={handleSaveRefId} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      )}

      {/* Resolution Confirmation Modal */}
      {showResolutionModal && (
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.cardBg }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Has the issue actually been resolved?</Text>
            <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
              Confirm whether the problem on ground in {complaint.village} has been repaired.
            </Text>

            <Button
              title="✅ YES — PROBLEM FIXED"
              onPress={() => handleConfirmResolution(true)}
              style={{ marginVertical: 8, backgroundColor: '#10B981' }}
            />

            <View style={{ marginVertical: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8 }}>
              <Text style={[styles.modalTitle, { color: '#EF4444', fontSize: 15 }]}>❌ NO — PROBLEM STILL EXISTS</Text>
              <InputField
                label="Reason / Explanation"
                placeholder="Explain why the problem still exists..."
                value={reopenReasonInput}
                onChangeText={setReopenReasonInput}
                multiline
                numberOfLines={3}
              />
              <Button title={reopenPhotoUri ? 'Photo Uploaded ✅' : '📷 Upload New Photo'} onPress={handlePickReopenPhoto} variant="outline" style={{ marginBottom: 8 }} />
              <Button title="Submit Reopening Request" onPress={() => handleConfirmResolution(false)} style={{ backgroundColor: '#EF4444' }} />
            </View>

            <Button title="Close Modal" variant="secondary" onPress={() => setShowResolutionModal(false)} style={{ marginTop: 8 }} />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.three, borderBottomWidth: 1 },
  backBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 16, fontWeight: 'bold' },
  voiceReadBtn: { padding: 6 },
  scrollContent: { padding: Spacing.three },
  card: { padding: Spacing.three, borderRadius: Radius.md, borderWidth: 1, marginBottom: Spacing.three },
  complaintImage: { width: '100%', height: 180, borderRadius: Radius.md, marginBottom: Spacing.two },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  refNumber: { fontSize: 16, fontWeight: 'bold' },
  complaintTitle: { fontSize: 17, fontWeight: 'bold', marginBottom: 4 },
  locationLine: { fontSize: 13, marginBottom: Spacing.two },
  govRefBox: { padding: Spacing.three, borderRadius: Radius.md, borderWidth: 1, flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.three },
  govRefLabel: { fontSize: 12, fontWeight: '600' },
  govRefValue: { fontSize: 15, fontWeight: 'bold', marginTop: 2 },
  actionRow: { flexDirection: 'row' },
  cardSectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 6 },
  cardSubtext: { fontSize: 13, marginBottom: Spacing.two },
  timelineList: { marginTop: Spacing.two },
  timelineItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  timelineIcon: { fontSize: 18, marginRight: 12 },
  timelineContent: { flex: 1 },
  timelineTitle: { fontSize: 14, fontWeight: 'bold' },
  timelineDate: { fontSize: 12 },
  letterContainer: { padding: Spacing.three, borderRadius: Radius.md, borderWidth: 1, marginTop: Spacing.two },
  letterBodyText: { fontSize: 13, lineHeight: 19 },
  modalOverlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: Spacing.three, zIndex: 999 },
  modalBox: { width: '100%', maxWidth: 440, padding: Spacing.four, borderRadius: Radius.md },
  modalTitle: { fontSize: 17, fontWeight: 'bold', marginBottom: 6 },
  modalSub: { fontSize: 13, marginBottom: Spacing.two },
  modalActions: { flexDirection: 'row', marginTop: Spacing.three },
});
