import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, SafeAreaView, useColorScheme } from 'react-native';
import { useApp } from '../../contexts/AppContext';
import { Colors, Spacing } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { t } from '../../translations/i18n';
import MapComponent from '../../components/maps/MapComponent';
import { complaintService, Complaint } from '../../services/complaintService';
import { getCoordinatesForLocation } from '../../utils/locationCoordinates';

import { locationService } from '../../services/locationService';

export default function MapScreen() {
  const { profile, language } = useApp();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  const [complaints, setComplaints] = useState<Complaint[]>([]);

  // Calculate default coordinates from profile location
  const userCoords = getCoordinatesForLocation(
    profile?.village || 'Vellatur',
    profile?.mandal || 'Pendlimarri',
    profile?.district || 'Kadapa',
    profile?.state || 'Andhra Pradesh'
  );

  const [mapCenter, setMapCenter] = useState<{ latitude: number; longitude: number }>({
    latitude: userCoords.latitude,
    longitude: userCoords.longitude,
  });

  // Dynamic geocoding for exact village/district location
  useEffect(() => {
    let isMounted = true;
    const resolveExactLocation = async () => {
      if (profile?.village || profile?.mandal || profile?.district) {
        const geo = await locationService.geocodeLocation(
          profile.village || '',
          profile.mandal || '',
          profile.district || '',
          profile.state || 'Andhra Pradesh'
        );
        if (isMounted && geo && geo.latitude && geo.longitude) {
          setMapCenter(geo);
        }
      }
    };
    resolveExactLocation();
    return () => {
      isMounted = false;
    };
  }, [profile]);

  const activeLat = mapCenter.latitude;
  const activeLng = mapCenter.longitude;

  useEffect(() => {
    const loadMapIssues = async () => {
      if (!profile) return;
      const issues = await complaintService.getNearbyIssues(
        activeLat,
        activeLng,
        profile.village || 'Vellatur'
      );
      setComplaints(issues);
    };
    loadMapIssues();
  }, [profile, activeLat, activeLng]);

  // Convert complaints list to map markers
  const mapMarkers = complaints.map((c) => ({
    id: c.id,
    latitude: c.latitude,
    longitude: c.longitude,
    title: c.title,
    category: c.issue_category,
    severity: c.severity,
    status: c.status,
  }));

  const formattedAddress = [
    profile?.address_line,
    profile?.village ? `${profile.village} Village` : '',
    profile?.mandal ? `${profile.mandal} Mandal` : '',
    profile?.district ? `${profile.district} District` : '',
    profile?.state || 'Andhra Pradesh',
    profile?.pincode ? `- ${profile.pincode}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      
      {/* Clean Screen Header */}
      <View style={[styles.headerBar, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('map.title')}</Text>
      </View>

      {/* User Saved Profile Address Location Banner */}
      <View style={[styles.locationBanner, { backgroundColor: colors.cardBg, borderColor: colors.primary }]}>
        <Ionicons name="location" size={24} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.locationBannerAddress, { color: colors.text }]}>
            {formattedAddress}
          </Text>
        </View>
      </View>

      {/* Clean Map View centered on Profile Address */}
      <View style={styles.mapFrame}>
        <MapComponent
          initialLatitude={activeLat}
          initialLongitude={activeLng}
          interactive={false}
          markers={mapMarkers}
          userAddressLabel={formattedAddress}
          onMarkerPress={(m) => {
            console.log('Marker clicked:', m.id);
          }}
        />
      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  locationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    marginHorizontal: Spacing.three,
    marginTop: Spacing.two,
    marginBottom: Spacing.two,
    borderRadius: Spacing.two,
    borderWidth: 1.5,
    gap: Spacing.two,
  },
  locationBannerTitle: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  locationBannerAddress: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  mapFrame: {
    flex: 1,
    marginHorizontal: Spacing.two,
    marginBottom: Spacing.two,
    borderRadius: Spacing.two,
    overflow: 'hidden',
  },
});
