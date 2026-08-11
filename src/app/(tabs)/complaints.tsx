import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  ScrollView,
  Image,
  SafeAreaView,
  ActivityIndicator,
  useColorScheme,
  Platform,
  Linking,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useApp } from '../../contexts/AppContext';
import { Colors, Spacing, Radius } from '../../constants/theme';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Ionicons } from '@expo/vector-icons';
import { t } from '../../translations/i18n';
import { complaintService, Complaint, getComplaintImageUri } from '../../services/complaintService';

export default function ComplaintsScreen() {
  const { profile, user } = useApp();
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [activeTab, setActiveTab] = useState<'submitted' | 'in_progress' | 'completed' | 'all'>('submitted');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadComplaints();
    }, [profile, user])
  );

  const loadComplaints = async () => {
    setLoading(true);
    try {
      const activeId = profile?.id || user?.id || '';
      const data = activeId ? await complaintService.getComplaints(activeId) : [];
      setComplaints(data);
    } catch (err) {
      console.warn(err);
    } finally {
      setLoading(false);
    }
  };

  const openGovTrackingUrl = async (c: Complaint) => {
    const url = c.government_tracking_url || c.government_portal_url || 'https://pgportal.gov.in/Status';
    try {
      if (Platform.OS === 'web') {
        window.open(url, '_blank');
      } else {
        await WebBrowser.openBrowserAsync(url);
      }
    } catch (_) {
      Linking.openURL(url);
    }
  };

  const submittedList = complaints.filter((c) => {
    const s = (c.status || '').toString();
    return (
      s === 'CITIZEN_SUBMITTED' ||
      s === 'REFERENCE_ID_ADDED' ||
      s === 'PORTAL_OPENED' ||
      s === 'READY_FOR_SUBMISSION' ||
      s === 'Submitted' ||
      s === 'New'
    );
  });

  const inProgressList = complaints.filter((c) => {
    const s = (c.status || '').toString();
    return (
      s === 'TRACKING' ||
      s === 'Under Review' ||
      s === 'Assigned' ||
      s === 'In Progress' ||
      s === 'Work in Progress'
    );
  });

  const completedList = complaints.filter((c) => {
    const s = (c.status || '').toString();
    return s === 'RESOLVED' || s === 'CITIZEN_CONFIRMED' || s === 'CLOSED' || s === 'Resolved' || s === 'Work Completed';
  });

  const getFilteredList = () => {
    switch (activeTab) {
      case 'submitted':
        return submittedList;
      case 'in_progress':
        return inProgressList;
      case 'completed':
        return completedList;
      default:
        return complaints;
    }
  };

  const currentList = getFilteredList();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>📱 My Complaints</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: Spacing.two }}>
          <Pressable
            onPress={() => setActiveTab('submitted')}
            style={[styles.tabBtn, activeTab === 'submitted' && { borderBottomColor: colors.primary, borderBottomWidth: 3 }]}>
            <Text style={[styles.tabLabel, { color: activeTab === 'submitted' ? colors.primary : colors.textSecondary }]}>
              Submitted ({submittedList.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('in_progress')}
            style={[styles.tabBtn, activeTab === 'in_progress' && { borderBottomColor: '#F59E0B', borderBottomWidth: 3 }]}>
            <Text style={[styles.tabLabel, { color: activeTab === 'in_progress' ? '#F59E0B' : colors.textSecondary }]}>
              In Progress ({inProgressList.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('completed')}
            style={[styles.tabBtn, activeTab === 'completed' && { borderBottomColor: '#10B981', borderBottomWidth: 3 }]}>
            <Text style={[styles.tabLabel, { color: activeTab === 'completed' ? '#10B981' : colors.textSecondary }]}>
              Resolved ({completedList.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('all')}
            style={[styles.tabBtn, activeTab === 'all' && { borderBottomColor: '#3B82F6', borderBottomWidth: 3 }]}>
            <Text style={[styles.tabLabel, { color: activeTab === 'all' ? '#3B82F6' : colors.textSecondary }]}>
              All ({complaints.length})
            </Text>
          </Pressable>
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: Spacing.five }} />
        ) : currentList.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="document-text-outline" size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No complaints in this category yet.</Text>
            <Button
              title="📸 Report New Civic Issue"
              onPress={() => router.push('/(tabs)/report')}
              style={{ marginTop: Spacing.three }}
            />
          </View>
        ) : (
          currentList.map((item) => {
            const img = getComplaintImageUri(item);
            return (
              <View key={item.id} style={[styles.complaintCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                <Image source={{ uri: img }} style={styles.cardImage} />

                <View style={styles.cardBody}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={[styles.refNumText, { color: colors.primary }]}>
                      {item.reference_number}
                    </Text>
                    <Badge type="status" value={item.status} />
                  </View>

                  <Text style={[styles.cardTitleText, { color: colors.text }]}>{item.title}</Text>

                  <Text style={[styles.cardLocationText, { color: colors.textSecondary }]}>
                    📍 {item.village} Village, {item.mandal} Mandal
                  </Text>

                  <View style={[styles.govRefRow, { backgroundColor: 'rgba(59, 130, 246, 0.1)' }]}>
                    <Text style={[styles.govRefTitle, { color: colors.textSecondary }]}>
                      Govt Ref ID:{' '}
                      <Text style={{ color: '#3B82F6', fontWeight: 'bold' }}>
                        {item.government_reference_id || 'Pending Entry'}
                      </Text>
                    </Text>
                  </View>

                  <View style={styles.cardActionsRow}>
                    <Button
                      title="🔍 View Details"
                      onPress={() => router.push(`/complaint/${item.id}` as any)}
                      variant="outline"
                      style={{ flex: 1, marginRight: 6 }}
                    />
                    <Button
                      title="🏛️ Open Govt Tracking"
                      onPress={() => openGovTrackingUrl(item)}
                      style={{ flex: 1 }}
                    />
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerBar: { padding: Spacing.three, borderBottomWidth: 1 },
  headerTitle: { fontSize: 20, fontWeight: 'bold' },
  tabBtn: { paddingVertical: 8, paddingHorizontal: 16, marginRight: 8 },
  tabLabel: { fontSize: 14, fontWeight: '600' },
  scrollContent: { padding: Spacing.three },
  emptyBox: { padding: Spacing.five, alignItems: 'center', marginTop: Spacing.four },
  emptyText: { fontSize: 14, marginTop: 12 },
  complaintCard: { borderRadius: Radius.md, borderWidth: 1, marginBottom: Spacing.three, overflow: 'hidden' },
  cardImage: { width: '100%', height: 160 },
  cardBody: { padding: Spacing.three },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  refNumText: { fontSize: 15, fontWeight: 'bold' },
  cardTitleText: { fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  cardLocationText: { fontSize: 13, marginBottom: 8 },
  govRefRow: { padding: 8, borderRadius: 6, marginBottom: 12 },
  govRefTitle: { fontSize: 13 },
  cardActionsRow: { flexDirection: 'row' },
});
