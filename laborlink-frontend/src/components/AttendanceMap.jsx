import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [12.9716, 77.5946]; // Bangalore

export default function AttendanceMap({ workers = [], siteLocation, siteName, geofenceRadius }) {
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    setMapReady(true);
  }, []);

  const center = siteLocation?.lat
    ? [siteLocation.lat, siteLocation.lng]
    : DEFAULT_CENTER;

  if (!mapReady) {
    return (
      <div className="bg-gray-100 rounded-2xl h-64 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin text-3xl mb-2">📍</div>
          <p className="text-sm text-gray-500">Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden shadow-sm border border-gray-100">
      <MapContainer
        center={center}
        zoom={15}
        style={{ height: '300px', width: '100%' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {siteLocation?.lat && (
          <>
            <Marker position={[siteLocation.lat, siteLocation.lng]}>
              <Popup>
                <strong>{siteName || 'Site'}</strong>
                <br />Geofence center
              </Popup>
            </Marker>
            {geofenceRadius && (
              <Circle
                center={[siteLocation.lat, siteLocation.lng]}
                radius={geofenceRadius}
                pathOptions={{ color: '#3b82f6', fillColor: '#3b82f6', fillOpacity: 0.1 }}
              />
            )}
          </>
        )}

        {workers.filter(w => w.location?.lat).map((w, i) => (
          <Marker
            key={w.workerId || i}
            position={[w.location.lat, w.location.lng]}
          >
            <Popup>
              <strong>{w.name || w.workerId}</strong>
              <br />
              {w.isPresent ? '✅ Present' : '❌ Absent'}
              {w.lastSeen && <br />}
              {w.lastSeen && `Last: ${new Date(w.lastSeen).toLocaleTimeString('en-IN')}`}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
