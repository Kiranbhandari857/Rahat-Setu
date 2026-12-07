import { useState, useMemo, useEffect } from 'react';
import {
  Waves,
  Flame,
  Activity,
  Mountain,
  MapPin,
  Camera,
  Send,
  Building2,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';

const HAZARDS = [
  {
    id: 'Flood',
    label: 'Flood',
    sub: 'Water level & inundation',
    icon: Waves,
    accent: 'from-cyan-500/20 to-blue-600/20 border-cyan-500/50 text-cyan-300',
    ring: 'ring-cyan-500/40',
  },
  {
    id: 'Forest Fire',
    label: 'Forest Fire',
    sub: 'Active fire & smoke plume',
    icon: Flame,
    accent: 'from-orange-500/20 to-red-600/20 border-orange-500/50 text-orange-300',
    ring: 'ring-orange-500/40',
  },
  {
    id: 'Earthquake',
    label: 'Earthquake',
    sub: 'Structural damage report',
    icon: Activity,
    accent: 'from-rose-500/20 to-pink-600/20 border-rose-500/50 text-rose-300',
    ring: 'ring-rose-500/40',
  },
  {
    id: 'Landslide',
    label: 'Landslide',
    sub: 'Slope & road blockage',
    icon: Mountain,
    accent: 'from-amber-500/20 to-yellow-600/20 border-amber-500/50 text-amber-300',
    ring: 'ring-amber-500/40',
  },
];

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function CitizenPortal({ incidents, hospitals, alerts = [], onCreateIncident }) {
  const [type, setType] = useState('Flood');
  const [location, setLocation] = useState('Sahastradhara Road Sector-2');
  const [description, setDescription] = useState('');
  const [coords, setCoords] = useState({ lat: 30.335, lng: 78.055, x: 58, y: 42 });
  const [submittedId, setSubmittedId] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('Detecting your location via GPS…');

  // Auto GPS when the portal opens (needs HTTPS or localhost; manual pin is the fallback)
  useEffect(() => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS not supported - tap the map to pin manually');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        const x = Math.max(5, Math.min(95, ((lng - 77.98) / 0.13) * 100));
        const y = Math.max(8, Math.min(92, ((30.38 - lat) / 0.1) * 100));
        setCoords({ lat, lng, x, y });
        setGpsStatus('Location captured automatically via GPS');
      },
      () => setGpsStatus('GPS unavailable or denied - tap the map to pin manually'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  const sortedHospitals = useMemo(() => {
    return [...hospitals]
      .map((h) => ({
        ...h,
        distance: haversineKm(coords.lat, coords.lng, h.lat, h.lng),
      }))
      .sort((a, b) => a.distance - b.distance);
  }, [hospitals, coords]);

  const totalTraumaBeds = hospitals.reduce((sum, h) => sum + (h.trauma || 0), 0);
  const totalIcuBeds = hospitals.reduce((sum, h) => sum + (h.icu || 0), 0);

  const handleMapClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
    const lat = Number((30.38 - (yPct / 100) * 0.1).toFixed(3));
    const lng = Number((77.98 + (xPct / 100) * 0.13).toFixed(3));
    setCoords({ lat, lng, x: xPct, y: yPct });
  };

  const submitReport = async (priority) => {
    setSubmitting(true);
    try {
      const newId = await onCreateIncident({
        type,
        location,
        lat: coords.lat,
        lng: coords.lng,
        description,
        imageFile,
        priority,
      });
      setSubmittedId(newId);
      setDescription('');
      setImageFile(null);
      setTimeout(() => setSubmittedId(null), 4000);
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitReport('Normal');
  };

  return (
    <div className="space-y-6">
      {/* Disaster alerts broadcast by the Control Room */}
      {alerts.slice(0, 2).map((a) => (
        <div key={a.id} className="flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-300">
              Disaster Alert • {a.severity} • {a.time}
            </p>
            <p className="text-sm text-white mt-0.5">{a.message}</p>
          </div>
        </div>
      ))}

      {/* Visual Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        <img
          src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80"
          alt="Uttarakhand mountain valley landscape"
          className="absolute inset-0 w-full h-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-slate-950/40" />

        <div className="relative p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              Dehradun Sector • Emergency Citizen Response Network
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Report Hazards in Seconds. Trigger Coordinated Rescue.
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Pin your exact GPS coordinates, run instant YOLOv8n visual verification, and connect directly with the Control Room, SDRF/NDRF units, and nearest MSCC hospitals.
            </p>
          </div>

          {/* Mini KPI Pills */}
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3.5 backdrop-blur">
              <p className="text-[11px] text-slate-400 uppercase tracking-wider">Active Reports</p>
              <p className="text-2xl font-bold text-white mt-1">{incidents.length}</p>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3.5 backdrop-blur">
              <p className="text-[11px] text-slate-400 uppercase tracking-wider">Trauma Beds</p>
              <p className="text-2xl font-bold text-emerald-400 mt-1">{totalTraumaBeds}</p>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3.5 backdrop-blur">
              <p className="text-[11px] text-slate-400 uppercase tracking-wider">ICU Ready</p>
              <p className="text-2xl font-bold text-cyan-400 mt-1">{totalIcuBeds}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main 12-Column Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Incident Reporting Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur p-6 space-y-6 shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-emerald-400" />
                Report a Multi-Hazard Incident
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Auto-syncs with Control Room GIS & Haversine responder dispatch
              </p>
            </div>
            {submittedId && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Broadcasted {submittedId}
              </span>
            )}
          </div>

          {/* Visual Hazard Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              1. Select Hazard Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {HAZARDS.map((h) => {
                const Icon = h.icon;
                const selected = type === h.id;
                return (
                  <button
                    type="button"
                    key={h.id}
                    onClick={() => setType(h.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? `bg-gradient-to-br ${h.accent} ring-2 ${h.ring} shadow-lg`
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-5 h-5 mb-2" />
                    <div className="text-sm font-semibold text-white">{h.label}</div>
                    <div className="text-[11px] text-slate-400 leading-tight mt-0.5">{h.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dark Radar GIS Grid */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                2. GPS Location (auto) - tap map to adjust
              </label>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                {coords.lat}°N, {coords.lng}°E
              </span>
            </div>

            <p className="text-[11px] text-slate-500 mb-2">{gpsStatus}</p>
            <div
              onClick={handleMapClick}
              className="relative h-48 rounded-xl border border-slate-700/80 bg-slate-950 overflow-hidden cursor-crosshair group"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(16,185,129,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,185,129,0.08) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            >
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-700 text-[11px] text-slate-300 font-medium">
                Dehradun Sector GIS Grid • Click anywhere to pin
              </div>

              {/* Pulsing Pin */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-200"
                style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
              >
                <span className="absolute -inset-3 rounded-full bg-rose-500/30 animate-ping" />
                <div className="relative w-7 h-7 rounded-full bg-rose-500 border-2 border-white flex items-center justify-center shadow-lg shadow-rose-500/50">
                  <MapPin className="w-4 h-4 text-white" />
                </div>
              </div>
            </div>
          </div>

          {/* Landmark + YOLOv8n Vision Check */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Landmark / Zone Name
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Clock Tower Underpass"
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Upload Incident Image
              </label>
              <label className="w-full rounded-xl border border-dashed border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-300 hover:border-emerald-500/60 flex items-center justify-center gap-2 cursor-pointer truncate">
                <Camera className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="truncate">{imageFile ? imageFile.name : 'Choose / capture photo (optional)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                />
              </label>
              <p className="text-[10px] text-slate-500 mt-1">
                Server runs AI analysis on the image (labelled simulated until YOLOv8 weights are connected).
              </p>
            </div>
          </div>

          {/* Situation Details */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Brief Situation Details
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Water level rising rapidly near residential lane, 2 families stranded..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 resize-none"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-all cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Submit Incident to Shared Control Room
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => submitReport('SOS')}
            className="w-full py-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-rose-500/30 transition-all cursor-pointer disabled:opacity-60"
          >
            <AlertTriangle className="w-4 h-4" />
            SOS - Send Emergency Request Now
          </button>
        </form>

        {/* Right 5 Cols: Nearest Hospitals + Recent Reports */}
        <div className="lg:col-span-5 space-y-6">
          {/* Nearest Hospitals */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-rose-400" />
                Nearest Emergency Care
              </h3>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
                Haversine Sorted
              </span>
            </div>

            <div className="space-y-3">
              {sortedHospitals.map((h) => (
                <div
                  key={h.id}
                  className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-semibold text-white">{h.name}</h4>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-xs font-semibold shrink-0">
                      {h.distance.toFixed(2)} km
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-3">
                    <div className="rounded-lg bg-slate-900 px-2.5 py-1.5 border border-slate-800/80">
                      <span className="text-[10px] text-slate-400 block">Trauma</span>
                      <span className="text-sm font-bold text-rose-400">{h.trauma}</span>
                    </div>
                    <div className="rounded-lg bg-slate-900 px-2.5 py-1.5 border border-slate-800/80">
                      <span className="text-[10px] text-slate-400 block">ICU</span>
                      <span className="text-sm font-bold text-cyan-400">{h.icu}</span>
                    </div>
                    <div className="rounded-lg bg-slate-900 px-2.5 py-1.5 border border-slate-800/80">
                      <span className="text-[10px] text-slate-400 block">General</span>
                      <span className="text-sm font-bold text-emerald-400">{h.general}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Reports */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur p-6 shadow-xl">
            <h3 className="text-base font-semibold text-white flex items-center gap-2 mb-4">
              <Clock className="w-5 h-5 text-cyan-400" />
              Recent Submitted Reports
            </h3>
            <div className="space-y-2.5">
              {incidents.slice(0, 4).map((inc) => (
                <div
                  key={inc.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950/80 border border-slate-800"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">
                      <span className="text-emerald-400 font-mono">{inc.id}</span> • {inc.type}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{inc.location}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-800 text-slate-200 border border-slate-700 shrink-0">
                    {inc.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}