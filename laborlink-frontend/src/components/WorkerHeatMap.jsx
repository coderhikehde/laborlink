import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const DISTRICTS = [
  { name: 'Bengaluru Urban', lat: 12.9716, lng: 77.5946, count: 12450 },
  { name: 'Mysuru', lat: 12.2958, lng: 76.6394, count: 8230 },
  { name: 'Hubli-Dharwad', lat: 15.3647, lng: 75.1240, count: 5670 },
  { name: 'Mangaluru', lat: 12.9141, lng: 74.8560, count: 3420 },
  { name: 'Belgaum', lat: 15.8497, lng: 74.4977, count: 6780 },
  { name: 'Gulbarga', lat: 17.3297, lng: 76.8343, count: 4560 },
  { name: 'Davangere', lat: 14.4644, lng: 75.9920, count: 3890 },
  { name: 'Shimoga', lat: 13.9299, lng: 75.5681, count: 2340 },
  { name: 'Tumkur', lat: 13.3377, lng: 77.1020, count: 4120 },
  { name: 'Raichur', lat: 16.2120, lng: 77.3439, count: 2890 },
  { name: 'Pune', lat: 18.5204, lng: 73.8567, count: 15200 },
  { name: 'Mumbai', lat: 19.0760, lng: 72.8777, count: 22100 },
  { name: 'Chennai', lat: 13.0827, lng: 80.2707, count: 18500 },
  { name: 'Coimbatore', lat: 11.0168, lng: 76.9558, count: 9800 },
  { name: 'Delhi', lat: 28.7041, lng: 77.1025, count: 31200 },
  { name: 'Lucknow', lat: 26.8467, lng: 80.9462, count: 12400 },
  { name: 'Ahmedabad', lat: 23.0225, lng: 72.5714, count: 14300 },
  { name: 'Jaipur', lat: 26.9124, lng: 75.7873, count: 8900 },
];

function getColor(count) {
  if (count >= 20000) return '#ef4444';
  if (count >= 10000) return '#f59e0b';
  if (count >= 5000) return '#3b82f6';
  return '#22c55e';
}

function getRadius(count) {
  if (count >= 20000) return 18;
  if (count >= 10000) return 14;
  if (count >= 5000) return 10;
  return 7;
}

export default function WorkerHeatMap({ districts: propDistricts }) {
  const data = propDistricts || DISTRICTS;
  const total = data.reduce((s, d) => s + d.count, 0);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-gray-800">📍 Worker Distribution Map</h3>
          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-semibold">
            {total.toLocaleString()} workers
          </span>
        </div>
      </div>

      <div className="relative">
        <MapContainer center={[20.5937, 78.9629]} zoom={5} style={{ height: '400px', width: '100%' }}
          scrollWheelZoom={false}>
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {data.map((d, i) => (
            <CircleMarker
              key={i}
              center={[d.lat, d.lng]}
              radius={getRadius(d.count)}
              pathOptions={{
                color: getColor(d.count),
                fillColor: getColor(d.count),
                fillOpacity: 0.6,
                weight: 2,
              }}
            >
              <Popup>
                <div className="text-center">
                  <p className="font-bold">{d.name}</p>
                  <p className="text-sm text-blue-600">{d.count.toLocaleString()} workers</p>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>

      <div className="p-3 flex items-center justify-center gap-4 text-xs text-gray-500 border-t border-gray-100">
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-500" /> &lt;5K</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-blue-500" /> 5-10K</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-yellow-500" /> 10-20K</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500" /> 20K+</span>
      </div>
    </div>
  );
}
