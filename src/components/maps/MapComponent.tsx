import React, { useState } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import { Spacing } from '../../constants/theme';

interface MapMarker {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  category: string;
  severity: string;
  status: string;
}

interface MapComponentProps {
  initialLatitude: number;
  initialLongitude: number;
  interactive?: boolean;
  onLocationSelect?: (lat: number, lng: number) => void;
  markers?: MapMarker[];
  onMarkerPress?: (marker: MapMarker) => void;
  userAddressLabel?: string;
}

export default function MapComponent({
  initialLatitude,
  initialLongitude,
  interactive = true,
  onLocationSelect,
  markers = [],
  onMarkerPress,
  userAddressLabel,
}: MapComponentProps) {
  const [selectedCoords, setSelectedCoords] = useState({
    latitude: initialLatitude,
    longitude: initialLongitude,
  });

  const handleDragEnd = (e: any) => {
    if (!interactive) return;
    const { latitude, longitude } = e.nativeEvent.coordinate;
    setSelectedCoords({ latitude, longitude });
    if (onLocationSelect) {
      onLocationSelect(latitude, longitude);
    }
  };

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: initialLatitude,
          longitude: initialLongitude,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        }}>
        {interactive ? (
          <Marker
            draggable
            coordinate={selectedCoords}
            onDragEnd={handleDragEnd}
            title="📍 Exact Issue Location"
            description="Drag to match the problem spot"
            pinColor="#EF4444"
          />
        ) : null}

        {!interactive && markers.map((m) => (
          <Marker
            key={m.id}
            coordinate={{ latitude: m.latitude, longitude: m.longitude }}
            onPress={() => onMarkerPress?.(m)}
            pinColor={
              m.severity === 'Critical'
                ? '#F44336'
                : m.severity === 'High'
                ? '#FF9800'
                : m.severity === 'Medium'
                ? '#2196F3'
                : '#4CAF50'
            }>
            <Callout>
              <View style={styles.callout}>
                <Text style={styles.calloutTitle}>{m.title}</Text>
                <Text style={styles.calloutMeta}>Category: {m.category}</Text>
                <Text style={styles.calloutMeta}>Status: {m.status}</Text>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  map: {
    ...StyleSheet.absoluteFill,
  },
  callout: {
    width: 160,
    padding: Spacing.one,
  },
  calloutTitle: {
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 4,
  },
  calloutMeta: {
    fontSize: 12,
  },
});
