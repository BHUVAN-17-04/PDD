import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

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
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'LOCATION_SELECT' && onLocationSelect) {
        onLocationSelect(event.data.latitude, event.data.longitude);
      } else if (event.data?.type === 'MARKER_PRESS' && onMarkerPress) {
        const match = markers.find((m) => m.id === event.data.id);
        if (match) onMarkerPress(match);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onLocationSelect, onMarkerPress, markers]);

  // Construct Leaflet HTML page utilizing OpenStreetMap tiles from OSM CDN
  const getLeafletHtml = () => {
    const markersJson = JSON.stringify(markers);
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          html, body, #map {
            height: 100%;
            margin: 0;
            padding: 0;
            background: #f4f6f4;
          }
          @keyframes pulseRing {
            0% { transform: scale(0.6); opacity: 0.9; }
            50% { transform: scale(1.2); opacity: 0.4; }
            100% { transform: scale(1.6); opacity: 0; }
          }
          .custom-red-pin {
            background: transparent;
            border: none;
          }
          .custom-popup h3 {
            margin: 0 0 5px 0;
            font-size: 14px;
            color: #1b2e1e;
          }
          .custom-popup p {
            margin: 0;
            font-size: 12px;
            color: #5a6e5d;
          }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          const map = L.map('map').setView([${initialLatitude}, ${initialLongitude}], 14);
          
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '© OpenStreetMap contributors'
          }).addTo(map);

          // Always add exact user location pin & pulse ring
          const homeIcon = new L.Icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-violet.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
            iconSize: [30, 48],
            iconAnchor: [15, 48],
            popupAnchor: [1, -40],
            shadowSize: [41, 41]
          });
          const homeCircle = L.circle([${initialLatitude}, ${initialLongitude}], {
            color: '#8B5CF6',
            fillColor: '#8B5CF6',
            fillOpacity: 0.25,
            radius: 300
          }).addTo(map);
          const homeMarker = L.marker([${initialLatitude}, ${initialLongitude}], { icon: homeIcon }).addTo(map);
          const labelText = "${(userAddressLabel || '📍 Exact Selected Location').replace(/'/g, "\\'")}";
          homeMarker.bindPopup('<div class="custom-popup"><h3>📍 Exact Location</h3><p>' + labelText + '</p></div>').openPopup();

          if (${interactive ? 'true' : 'false'}) {
            // 1. Embedded SVG Teardrop Red Pin (100% guaranteed rendering on all browsers)
            const svgPinUrl = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="36" height="54"><path fill="%23EF4444" stroke="%23FFFFFF" stroke-width="2" d="M12 0C5.37 0 0 5.37 0 12c0 9 12 24 12 24s12-15 12-24c0-6.63-5.37-12-12-12z"/><circle cx="12" cy="12" r="5" fill="%23FFFFFF"/></svg>';

            const redIcon = L.icon({
              iconUrl: svgPinUrl,
              iconSize: [38, 56],
              iconAnchor: [19, 56],
              popupAnchor: [0, -52]
            });

            // 2. Solid vector circle dot directly in Leaflet SVG layer
            const pinCircle = L.circleMarker([${initialLatitude}, ${initialLongitude}], {
              radius: 12,
              color: '#FFFFFF',
              weight: 4,
              fillColor: '#EF4444',
              fillOpacity: 1,
              pane: 'markerPane'
            }).addTo(map);

            // 3. Accuracy zone pulse circle
            const accuracyCircle = L.circle([${initialLatitude}, ${initialLongitude}], {
              color: '#EF4444',
              fillColor: '#EF4444',
              fillOpacity: 0.2,
              radius: 100
            }).addTo(map);

            const marker = L.marker([${initialLatitude}, ${initialLongitude}], {
              draggable: true,
              icon: redIcon,
              zIndexOffset: 10000
            }).addTo(map);

            marker.bindPopup('<div class="custom-popup"><h3>📍 Exact Issue Location</h3><p>GPS: ${initialLatitude.toFixed(4)}, ${initialLongitude.toFixed(4)}</p><p style="color:#ef4444;font-weight:700;">Drag pin or tap map to adjust</p></div>').openPopup();

            map.on('click', function(e) {
              marker.setLatLng(e.latlng);
              pinCircle.setLatLng(e.latlng);
              accuracyCircle.setLatLng(e.latlng);
              window.parent.postMessage({
                type: 'LOCATION_SELECT',
                latitude: e.latlng.lat,
                longitude: e.latlng.lng
              }, '*');
            });

            marker.on('dragend', function(event) {
              const position = marker.getLatLng();
              pinCircle.setLatLng(position);
              accuracyCircle.setLatLng(position);
              window.parent.postMessage({
                type: 'LOCATION_SELECT',
                latitude: position.lat,
                longitude: position.lng
              }, '*');
            });
          } else {
            // Render other community issue markers
            const markersData = ${markersJson};
            markersData.forEach(function(m) {
              // Custom colors based on severity
              const color = m.severity === 'Critical' ? 'red' : m.severity === 'High' ? 'orange' : m.severity === 'Medium' ? 'blue' : 'green';
              
              // Leaflet icon customization filter
              const markerIcon = new L.Icon({
                iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-' + color + '.png',
                shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
                iconSize: [25, 41],
                iconAnchor: [12, 41],
                popupAnchor: [1, -34],
                shadowSize: [41, 41]
              });

              const leafletMarker = L.marker([m.latitude, m.longitude], { icon: markerIcon }).addTo(map);
              
              leafletMarker.bindPopup('<div class="custom-popup"><h3>' + m.title + '</h3><p><b>Severity:</b> ' + m.severity + '</p><p><b>Status:</b> ' + m.status + '</p></div>');
              
              leafletMarker.on('click', function() {
                window.parent.postMessage({
                  type: 'MARKER_PRESS',
                  id: m.id
                }, '*');
              });
            });
          }
        </script>
      </body>
      </html>
    `;
  };

  return (
    <View style={styles.container}>
      <iframe
        ref={iframeRef}
        srcDoc={getLeafletHtml()}
        style={{ width: '100%', height: '100%', border: 'none' }}
        title="OpenStreetMap View"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    minHeight: 250,
    position: 'relative',
    overflow: 'hidden',
  },
});
