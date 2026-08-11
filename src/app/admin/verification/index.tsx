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
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/theme';
import { Complaint, complaintService } from '../../../services/complaintService';
import { adminService } from '../../../services/adminService';

export default function VerificationQueueScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [queue, setQueue] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    loadQueue();
  }, []);

  const loadQueue = async () => {
    setLoading(true);
    const all = await complaintService.getAllComplaints();
    // Filter pending/submitted complaints needing verification
    const pending = all.filter((c: Complaint) => c.status === 'New' || c.status === 'Submitted' || c.status === 'Draft' || c.status === 'Under Review');
    setQueue(pending);
    setLoading(false);
  };

  const handleApprove = async (id: string) => {
    setProcessingId(id);
    await adminService.updateComplaintStatus(id, 'Verified', 'AI predictions verified and approved by Verification Officer');
    setProcessingId(null);
    loadQueue();
  };

  const handleReject = async (id: string) => {
    if (confirm('Reject this complaint as duplicate, invalid, or spam?')) {
      setProcessingId(id);
      await adminService.updateComplaintStatus(id, 'Closed', 'Rejected: Flagged as non-issue or duplicate');
      setProcessingId(null);
      loadQueue();
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.textSecondary, marginTop: 10 }}>Loading Verification Queue...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Verification Queue & AI Review Center</Text>
          <Text style={[styles.subTitle, { color: colors.textSecondary }]}>
            Review AI Vision classifications, verify photos, and approve or reject issues ({queue.length} pending verification)
          </Text>
        </View>
        <Pressable onPress={loadQueue} style={[styles.refreshBtn, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Ionicons name="refresh-sharp" size={16} color={colors.text} />
          <Text style={[styles.refreshText, { color: colors.text }]}>Refresh Queue</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.queueGrid} showsVerticalScrollIndicator={false}>
        {queue.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Ionicons name="checkmark-done-circle-outline" size={54} color="#10B981" />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Verification Queue Clear!</Text>
            <Text style={{ color: colors.textSecondary, marginTop: 4 }}>All citizen complaints have been verified by officers.</Text>
          </View>
        ) : (
          queue.map((item) => (
            <View key={item.id} style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
              <View style={styles.cardHeader}>
                <View style={styles.refBadge}>
                  <Text style={styles.refBadgeText}>REF: {item.ref_number}</Text>
                </View>
                <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                  Submitted {new Date(item.created_at).toLocaleDateString()}
                </Text>
              </View>

              <View style={styles.cardContent}>
                {/* Photo Evidence */}
                {item.media_url ? (
                  <Image source={{ uri: item.media_url }} style={styles.thumbImage} resizeMode="cover" />
                ) : (
                  <View style={[styles.noImage, { backgroundColor: colors.background }]}>
                    <Ionicons name="image-outline" size={28} color={colors.textSecondary} />
                  </View>
                )}

                {/* Details & AI Predictions */}
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={[styles.itemTitle, { color: colors.text }]}>{item.title}</Text>
                  <Text style={[styles.itemLoc, { color: colors.textSecondary }]}>
                    📍 {item.village}, {item.mandal}, {item.district}
                  </Text>

                  {/* AI Vision Metadata */}
                  {item.ai_result && (
                    <View style={[styles.aiBox, { backgroundColor: colors.background }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>
                          🤖 AI Prediction: {item.ai_result.issue_category}
                        </Text>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: '#059669' }}>
                          {item.ai_result.confidence_score}% Confidence
                        </Text>
                      </View>
                      <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                        Authority: {item.ai_result.recommended_authority}
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Action Buttons */}
              <View style={[styles.cardFooter, { borderTopColor: colors.border }]}>
                <Pressable
                  onPress={() => router.push(`/admin/issues/${item.id}` as any)}
                  style={[styles.btn, { backgroundColor: colors.background }]}
                >
                  <Ionicons name="eye-sharp" size={14} color={colors.text} />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: colors.text }}>Inspect Details</Text>
                </Pressable>

                <Pressable
                  onPress={() => handleReject(item.id)}
                  disabled={processingId === item.id}
                  style={[styles.btn, { backgroundColor: '#FEE2E2' }]}
                >
                  <Ionicons name="close-circle-sharp" size={14} color="#DC2626" />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#DC2626' }}>Reject / Spam</Text>
                </Pressable>

                <Pressable
                  onPress={() => handleApprove(item.id)}
                  disabled={processingId === item.id}
                  style={[styles.btn, { backgroundColor: '#10B981' }]}
                >
                  {processingId === item.id ? (
                    <ActivityIndicator color="#FFF" size="small" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle-sharp" size={14} color="#FFF" />
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#FFF' }}>Approve & Verify</Text>
                    </>
                  )}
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

  queueGrid: { gap: 14 },
  emptyBox: { borderRadius: 12, borderWidth: 1, padding: 40, alignItems: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '800', marginTop: 12 },

  card: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.05)' },
  refBadge: { backgroundColor: '#3B82F6', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  refBadgeText: { color: '#FFF', fontSize: 11, fontWeight: '800' },

  cardContent: { flexDirection: 'row', gap: 14, padding: 14 },
  thumbImage: { width: 100, height: 90, borderRadius: 8 },
  noImage: { width: 100, height: 90, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  itemTitle: { fontSize: 15, fontWeight: '800' },
  itemLoc: { fontSize: 12 },
  aiBox: { padding: 8, borderRadius: 6, marginTop: 4 },

  cardFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, padding: 12, borderTopWidth: 1 },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
});
