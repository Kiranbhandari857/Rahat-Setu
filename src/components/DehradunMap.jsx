import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { LocateFixed } from 'lucide-react';

export default function DehradunMap({
  incidents = [],
  hospitals = [],
  teams = [],
  routes = [],
  selectedCoords = null,
  onSelectLocation = null,
  selectedIncidentId = null,
  onSelectIncident = null,
  height = 'h-72',
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const layerGroupRef = useRef(null);
  const coordsHudRef = useRef(null);
  const onSelectLocationRef = useRef(onSelectLocation);
  const onSelectIncidentRef = useRef(onSelectIncident);
  const lastFlyRef = useRef('');
  const lastBoundsKeyRef = useRef('');

  const [mapStyle, setMapStyle] = useState('dark');
  const [userCoords, setUserCoords] = useState(null);
  const [locating, setLocating] = useState(false);

  onSelectLocationRef.current = onSelectLocation;
  onSelectIncidentRef.current = onSelectIncident;

  // Center map on the user's live GPS location
  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = Number(position.coords.latitude.toFixed(4));
        const lng = Number(position.coords.longitude.toFixed(4));

        setUserCoords({ lat, lng });

        if (coordsHudRef.current) {
          coordsHudRef.current.textContent = `LAT ${lat.toFixed(4)}°N • LNG ${lng.toFixed(4)}°E`;
        }

        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([lat, lng], 14, { duration: 1.0 });
        }

        if (onSelectLocationRef.current) {
          onSelectLocationRef.current({ lat, lng });
          try {
            const res = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14`
            );
            const data = await res.json();
            const addr = data.address || {};
            const place =
              addr.suburb ||
              addr.town ||
              addr.city ||
              addr.village ||
              addr.county ||
              addr.state_district ||
              'Live GPS Location';
            const district =
              addr.state_district && addr.state_district !== place
                ? `, ${addr.state_district}`
                : '';
            onSelectLocationRef.current({ lat, lng, placeName: `${place}${district}` });
          } catch {
            onSelectLocationRef.current({ lat, lng, placeName: `GPS (${lat}, ${lng})` });
          }
        }

        setLocating(false);
      },
      () => {
        setLocating(false);
        alert(
          'Unable to fetch location. Please allow Location permission in Chrome and macOS System Settings.'
        );
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
    );
  };

  // 1. Initialize Leaflet Map once (Uttarakhand state view)
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [30.0668, 79.0193],
      zoom: 8,
      minZoom: 6,
      zoomControl: true,
    });

    map.on('mousemove', (e) => {
      if (coordsHudRef.current) {
        const lat = e.latlng.lat.toFixed(4);
        const lng = e.latlng.lng.toFixed(4);
        coordsHudRef.current.textContent = `LAT ${lat}°N • LNG ${lng}°E`;
      }
    });

    map.on('click', async (e) => {
      if (!onSelectLocationRef.current) return;
      const lat = Number(e.latlng.lat.toFixed(4));
      const lng = Number(e.latlng.lng.toFixed(4));

      onSelectLocationRef.current({ lat, lng });

      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14`
        );
        const data = await res.json();
        const addr = data.address || {};
        const place =
          addr.suburb ||
          addr.town ||
          addr.city ||
          addr.village ||
          addr.county ||
          addr.state_district ||
          'Uttarakhand Sector';
        const district =
          addr.state_district && addr.state_district !== place
            ? `, ${addr.state_district}`
            : '';
        onSelectLocationRef.current({ lat, lng, placeName: `${place}${district}` });
      } catch {
        // Ignore reverse-geocoding network failures
      }
    });

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // 2. Switch between Dark Tactical OSM and Esri Satellite
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    if (mapStyle === 'satellite') {
      tileLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { attribution: 'Tiles &copy; Esri', maxZoom: 18 }
      ).addTo(map);
    } else {
      tileLayerRef.current = L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
          className: 'dark-osm-tiles',
        }
      ).addTo(map);
    }
  }, [mapStyle]);

  // 3. Fly to newly selected / GPS-detected coordinates
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedCoords?.lat || !selectedCoords?.lng) return;

    const key = `${selectedCoords.lat},${selectedCoords.lng}`;
    if (lastFlyRef.current === key) return;
    lastFlyRef.current = key;

    map.flyTo([selectedCoords.lat, selectedCoords.lng], 12, { duration: 0.8 });
  }, [selectedCoords?.lat, selectedCoords?.lng]);

  // 4. Render road polylines and live markers
  useEffect(() => {
    const layer = layerGroupRef.current;
    const map = mapInstanceRef.current;
    if (!layer || !map) return;

    layer.clearLayers();
    const allRoutePoints = [];

    routes.forEach((route) => {
      if (!route?.coordinates?.length) return;
      allRoutePoints.push(...route.coordinates);

      L.polyline(route.coordinates, {
        color: route.color || '#38bdf8',
        weight: 8,
        opacity: 0.22,
      }).addTo(layer);

      const line = L.polyline(route.coordinates, {
        color: route.color || '#38bdf8',
        weight: 4,
        opacity: 0.95,
        dashArray: route.dashArray || null,
      }).addTo(layer);

      if (route.label) {
        line.bindPopup(`<div style="font-size:12px"><strong>${route.label}</strong></div>`);
      }
    });

    if (allRoutePoints.length > 1) {
      const boundsKey = `${allRoutePoints[0][0]},${allRoutePoints[0][1]}-${
        allRoutePoints[allRoutePoints.length - 1][0]
      },${allRoutePoints[allRoutePoints.length - 1][1]}-${allRoutePoints.length}`;

      if (lastBoundsKeyRef.current !== boundsKey) {
        lastBoundsKeyRef.current = boundsKey;
        map.fitBounds(L.latLngBounds(allRoutePoints), { padding: [36, 36] });
      }
    }

    hospitals.forEach((h) => {
      if (!h.lat || !h.lng) return;
      L.circleMarker([h.lat, h.lng], {
        radius: 7,
        color: '#10b981',
        fillColor: '#10b981',
        fillOpacity: 0.9,
        weight: 2,
      })
        .bindPopup(
          `<div style="font-size:12px">
            <strong style="color:#34d399">🏥 ${h.name}</strong><br/>
            Emergency: ${h.trauma ?? 0} | ICU: ${h.icu ?? 0}<br/>
            <span style="color:#94a3b8">${h.lat}°N, ${h.lng}°E</span>
          </div>`
        )
        .addTo(layer);
    });

    teams.forEach((t) => {
      if (!t.lat || !t.lng) return;
      const isAvailable = t.status === 'Available';
      L.circleMarker([t.lat, t.lng], {
        radius: 7,
        color: isAvailable ? '#38bdf8' : '#a855f7',
        fillColor: isAvailable ? '#38bdf8' : '#a855f7',
        fillOpacity: 0.95,
        weight: 2,
      })
        .bindPopup(
          `<div style="font-size:12px">
            <strong style="color:#38bdf8">🚒 ${t.name}</strong><br/>
            Status: ${t.status}<br/>
            <span style="color:#94a3b8">${t.lat}°N, ${t.lng}°E</span>
          </div>`
        )
        .addTo(layer);
    });

    incidents.forEach((inc) => {
      if (!inc.lat || !inc.lng) return;
      const isSelected = inc.id === selectedIncidentId;
      const color = inc.status === 'Resolved' ? '#64748b' : '#ef4444';

      const marker = L.circleMarker([inc.lat, inc.lng], {
        radius: isSelected ? 11 : 8,
        color: isSelected ? '#facc15' : color,
        fillColor: color,
        fillOpacity: 0.95,
        weight: isSelected ? 3 : 2,
      }).bindPopup(
        `<div style="font-size:12px">
          <strong style="color:#f87171">⚠️ ${inc.id} — ${inc.type}</strong><br/>
          ${inc.location}<br/>
          Status: <b>${inc.status}</b><br/>
          <span style="color:#94a3b8">${inc.lat}°N, ${inc.lng}°E</span>
        </div>`
      );

      marker.on('click', () => {
        if (onSelectIncidentRef.current) onSelectIncidentRef.current(inc.id);
      });
      marker.addTo(layer);
    });

    if (userCoords?.lat && userCoords?.lng) {
      L.circleMarker([userCoords.lat, userCoords.lng], {
        radius: 9,
        color: '#ffffff',
        fillColor: '#06b6d4',
        fillOpacity: 1,
        weight: 3,
      })
        .bindPopup(
          `<div style="font-size:12px">
            <strong style="color:#22d3ee">📡 Your Current GPS Location</strong><br/>
            Lat: ${userCoords.lat}°N • Lng: ${userCoords.lng}°E
          </div>`
        )
        .addTo(layer);
    }

    if (selectedCoords?.lat && selectedCoords?.lng) {
      L.circleMarker([selectedCoords.lat, selectedCoords.lng], {
        radius: 10,
        color: '#f59e0b',
        fillColor: '#fbbf24',
        fillOpacity: 0.95,
        weight: 3,
      })
        .bindPopup(
          `<div style="font-size:12px">
            <strong style="color:#fbbf24">📍 Selected Incident Pin</strong><br/>
            Lat: ${selectedCoords.lat}°N • Lng: ${selectedCoords.lng}°E
          </div>`
        )
        .addTo(layer);
    }
  }, [
    incidents,
    hospitals,
    teams,
    routes,
    userCoords?.lat,
    userCoords?.lng,
    selectedCoords?.lat,
    selectedCoords?.lng,
    selectedIncidentId,
  ]);

  return (
    <div className="relative rounded-xl overflow-hidden border border-slate-800">
      <div ref={mapContainerRef} className={`w-full ${height} z-0`} />

      {/* Top-Right Current Location + Map Style Switcher */}
      <div className="absolute top-2.5 right-2.5 z-[400] flex items-center gap-2">
        <button
          type="button"
          onClick={handleLocateMe}
          disabled={locating}
          title="Center map on my current location"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-slate-900 backdrop-blur border border-slate-700 text-[11px] font-semibold text-cyan-300 transition-colors cursor-pointer disabled:opacity-50"
        >
          <LocateFixed className={`w-3.5 h-3.5 ${locating ? 'animate-spin' : ''}`} />
          {locating ? 'Locating...' : 'My Location'}
        </button>

        <div className="flex bg-slate-950/90 backdrop-blur p-1 rounded-lg border border-slate-700 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setMapStyle('dark')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              mapStyle === 'dark'
                ? 'bg-emerald-500 text-slate-950 font-bold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Dark GIS
          </button>
          <button
            type="button"
            onClick={() => setMapStyle('satellite')}
            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
              mapStyle === 'satellite'
                ? 'bg-emerald-500 text-slate-950 font-bold'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Satellite
          </button>
        </div>
      </div>

      {/* Bottom-Left Legend */}
      <div className="absolute bottom-2 left-2 z-[400] flex flex-wrap items-center gap-3 bg-slate-950/85 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-800 text-[11px] text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Incident
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Hospital
        </span>
        {userCoords && (
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 border border-white" /> You
          </span>
        )}
        {teams.length > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" /> Rescue Unit
          </span>
        )}
        {routes.length > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-0.5 bg-cyan-400" /> Dispatch / Evac Route
          </span>
        )}
      </div>

      {/* Bottom-Right Live Cursor Lat/Lng HUD */}
      <div
        ref={coordsHudRef}
        className="absolute bottom-2 right-2 z-[400] bg-slate-950/90 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-700 font-mono text-[11px] text-emerald-300"
      >
        LAT 30.0668°N • LNG 79.0193°E
      </div>
    </div>
  );
}