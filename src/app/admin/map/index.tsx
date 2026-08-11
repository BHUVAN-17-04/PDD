import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  useColorScheme,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants/theme';
import { Complaint, complaintService } from '../../../services/complaintService';

export default function GISMapDashboardScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [selectedItem, setSelectedItem] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);

  const [filterSeverity, setFilterSeverity] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');

  useEffect(() => {
    loadMapData();
  }, []);

  const loadMapData = async () => {
    setLoading(true);
    const data = await complaintService.getAllComplaints();
    setComplaints(data);
    if (data.length > 0) setSelectedItem(data[0]);
    setLoading(false);
  };

  const filtered = complaints.filter((c) => {
    const matchSev = filterSeverity === 'All' || c.severity === filterSeverity;
    const matchSt = filterStatus === 'All' || c.status === filterStatus;
    return matchSev && matchSt;
  });

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.textSecondary, marginTop: 10 }}>Initializing GIS Map Layers...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>GIS Geographic Issue Map</Text>
          <Text style={[styles.subTitle, { color: colors.textSecondary }]}>
            Visual geographic distribution of civic complaints across villages ({filtered.length} pins active)
          </Text>
        </View>

        <View style={styles.filterRow}>
          {['All', 'Critical', 'High', 'Medium'].map((sev) => (
            <Pressable
              key={sev}
              onPress={() => setFilterSeverity(sev)}
              style={[
                styles.sevChip,
                {
                  backgroundColor: filterSeverity === sev ? colors.primary : colors.cardBg,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={{ color: filterSeverity === sev ? '#FFF' : colors.text, fontSize: 11, fontWeight: '700' }}>
                {sev}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* MAP & SIDE DETAILS WRAPPER */}
      <View style={styles.mapGrid}>
        {/* INTERACTIVE GIS MAP CONTAINER */}
        <View style={[styles.mapCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          {/* Simulated GIS Grid Layer */}
          <View style={styles.mapOverlayHeader}>
            <View style={styles.mapBadge}>
              <Ionicons name="location-sharp" size={14} color="#FFF" />
              <Text style={styles.mapBadgeText}>District GIS Grid Matrix (Guntur & Coastal AP)</Text>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.pinsGrid}>
            {filtered.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              const pinColor =
                item.severity === 'Critical'
                  ? '#EF4444'
                  : item.severity === 'High'
                  ? '#F59E0B'
                  : item.severity === 'Medium'
                  ? '#3B82F6'
                  : '#10B981';

              return (
                <Pressable
                  key={item.id}
                  onPress={() => setSelectedItem(item)}
                  style={[
                    styles.mapPinCard,
                    {
                      backgroundColor: colors.background,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                    isSelected && styles.selectedPinCard,
                  ]}
                >
                  <View style={[styles.pinDot, { backgroundColor: pinColor }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.pinTitle, { color: colors.text }]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={[styles.pinLoc, { color: colors.textSecondary }]}>
                      📍 {item.village} • {item.ref_number}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={14} color={colors.textSecondary} />
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* SELECTED ISSUE DETAILS PANEL */}
        <View style={[styles.detailsCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          {selectedItem ? (
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.detailHeader}>
                <View
                  style={[
                    styles.sevPill,
                    {
                      backgroundColor:
                        selectedItem.severity === 'Critical'
                          ? '#FEE2E2'
                          : selectedItem.severity === 'High'
                          ? '#FFEDD5'
                          : '#E0E7FF',
                    },
                  ]}
                >
                  <Text
                    style={{
                      color:
                        selectedItem.severity === 'Critical'
                          ? '#DC2626'
                          : selectedItem.severity === 'High'
                          ? '#D97706'
                          : '#4338CA',
                      fontSize: 11,
                      fontWeight: '800',
                    }}
                  >
                    {selectedItem.severity}
                  </Text>
                </View>
                <Text style={{ fontSize: 11, color: colors.textSecondary, fontWeight: '700' }}>
                  REF: {selectedItem.ref_number}
                </Text>
              </View>

              <Text style={[styles.detailTitle, { color: colors.text }]}>{selectedItem.title}</Text>
              <Text style={[styles.detailLoc, { color: colors.textSecondary }]}>
                📍 {selectedItem.village}, {selectedItem.mandal}, {selectedItem.district}
              </Text>

              <View style={[styles.gpsBox, { backgroundColor: colors.background }]}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>EXACT GPS COORDINATES:</Text>
                <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text, marginTop: 2 }}>
                  {selectedItem.latitude?.toFixed(5)}, {selectedItem.longitude?.toFixed(5)}
                </Text>
              </View>

              <Text style={[styles.descTitle, { color: colors.text }]}>Description:</Text>
              <Text style={[styles.descBody, { color: colors.textSecondary }]}>{selectedItem.description}</Text>

              <Pressable
                onPress={() => router.push(`/admin/issues/${selectedItem.id}` as any)}
                style={[styles.inspectBtn, { backgroundColor: colors.primary }]}
              >
                <Ionicons name="eye-sharp" size={16} color="#FFF" />
                <Text style={styles.inspectBtnText}>Inspect Full Complaint & Dispatch</Text>
              </Pressable>
            </ScrollView>
          ) : (
            <View style={styles.emptyPinBox}>
              <Ionicons name="map-outline" size={36} color={colors.textSecondary} />
              <Text style={{ color: colors.textSecondary, marginTop: 8 }}>Select a pin to view details</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '800' },
  subTitle: { fontSize: 12, marginTop: 2 },
  filterRow: { flexDirection: 'row', gap: 6 },
  sevChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, borderWidth: 1 },

  mapGrid: { flex: 1, flexDirection: 'row', gap: 16 },
  mapCard: { flex: 1.6, borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  mapOverlayHeader: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#E5E7EB', backgroundColor: '#F8FAFC' },
  mapBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#1E3A8A', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4, alignSelf: 'flex-start' },
  mapBadgeText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  pinsGrid: { padding: 14, gap: 10 },
  mapPinCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 8, borderWidth: 1 },
  selectedPinCard: { borderWidth: 2, shadowColor: '#2563EB', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 6 },
  pinDot: { width: 12, height: 12, borderRadius: 6 },
  pinTitle: { fontSize: 13, fontWeight: '700' },
  pinLoc: { fontSize: 11, marginTop: 1 },

  detailsCard: { flex: 1, minWidth: 280, borderWidth: 1, borderRadius: 12, padding: 16 },
  detailHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sevPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  detailTitle: { fontSize: 16, fontWeight: '800' },
  detailLoc: { fontSize: 12, marginTop: 2 },
  gpsBox: { padding: 10, borderRadius: 8, marginVertical: 12 },
  descTitle: { fontSize: 12, fontWeight: '700', marginTop: 4 },
  descBody: { fontSize: 12, lineHeight: 18, marginTop: 2 },
  inspectBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, height: 44, borderRadius: 8, marginTop: 20 },
  inspectBtnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  emptyPinBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
