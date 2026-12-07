import { useState, useMemo } from 'react';
import {
  Layers,
  Send,
  TrendingUp,
  AlertTriangle,
  ShieldAlert,
  Truck,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import { API_URL } from '../api.js';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

const FLOOD_RISK_DATA = [
  { horizon: 'T+1h', lstm: 62, xgboost: 58 },
  { horizon: 'T+2h', lstm: 71, xgboost: 66 },
  { horizon: 'T+3h', lstm: 84, xgboost: 79 },
  { horizon: 'T+4h', lstm: 90, xgboost: 86 },
  { horizon: 'T+5h', lstm: 78, xgboost: 74 },
  { horizon: 'T+6h', lstm: 68, xgboost: 64 },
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

export default function AdminDashboard({ incidents, teams, hospitals, alerts = [], onDispatch, onVerify, onSendAlert }) {
  const [selectedId, setSelectedId] = useState(incidents[0]?.id || null);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [selectedHospitalId, setSelectedHospitalId] = useState('');
  const [alertText, setAlertText] = useState('');
  const [alertSeverity, setAlertSeverity] = useState('Warning');

  const selectedIncident = useMemo(
    () => incidents.find((i) => i.id === selectedId) || incidents[0],
    [incidents, selectedId]
  );

  const sortedTeams = useMemo(() => {
    if (!selectedIncident) return teams;
    return [...teams]
      .map((t) => ({
        ...t,
        distance: haversineKm(selectedIncident.lat, selectedIncident.lng, t.lat, t.lng),
      }))
      .sort((a, b) => a.distance - b.distance);
  }, [teams, selectedIncident]);

  const sortedHospitals = useMemo(() => {
    if (!selectedIncident) return hospitals;
    return [...hospitals]
      .map((h) => ({
        ...h,
        distance: haversineKm(selectedIncident.lat, selectedIncident.lng, h.lat, h.lng),
      }))
      .sort((a, b) => a.distance - b.distance);
  }, [hospitals, selectedIncident]);

  const availableTeamsCount = teams.filter((t) => t.status === 'Available').length;
  const deployedTeamsCount = teams.filter((t) => t.status === 'Deployed').length;

  const handleDispatchSubmit = async (e) => {
    e.preventDefault();
    if (!selectedIncident) return;
    const teamToUse = selectedTeamId || sortedTeams.find((t) => t.status === 'Available')?.id || sortedTeams[0]?.id;
    const hospToUse = selectedHospitalId || sortedHospitals[0]?.id;
    if (teamToUse && hospToUse) {
      const ok = await onDispatch(selectedIncident.id, teamToUse, hospToUse);
      if (ok) {
        setSelectedTeamId('');
        setSelectedHospitalId('');
      }
    }
  };

  const handleAlertSubmit = async (e) => {
    e.preventDefault();
    if (!alertText.trim()) return;
    const ok = await onSendAlert(alertText, alertSeverity);
    if (ok) setAlertText('');
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <p className="text-xs text-slate-400 uppercase tracking-wider">Active Incidents</p>
          <p className="text-2xl font-bold text-white mt-1">{incidents.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <p className="text-xs text-slate-400 uppercase tracking-wider">Units Available</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">{availableTeamsCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <p className="text-xs text-slate-400 uppercase tracking-wider">Units Deployed</p>
          <p className="text-2xl font-bold text-amber-400 mt-1">{deployedTeamsCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <p className="text-xs text-slate-400 uppercase tracking-wider">Peak Flood Risk (T+4h)</p>
          <p className="text-2xl font-bold text-cyan-400 mt-1">90%</p>
        </div>
      </div>

      {/* Disaster Alert Broadcast */}
      <form
        onSubmit={handleAlertSubmit}
        className="rounded-2xl border border-rose-500/30 bg-slate-900/80 p-4 flex flex-col sm:flex-row gap-3 sm:items-center"
      >
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-300 shrink-0">
          <ShieldAlert className="w-4 h-4" />
          Broadcast Disaster Alert
        </div>
        <input
          type="text"
          value={alertText}
          onChange={(e) => setAlertText(e.target.value)}
          placeholder="e.g., Rispana river crossing danger level - avoid low-lying areas"
          className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
        />
        <select
          value={alertSeverity}
          onChange={(e) => setAlertSeverity(e.target.value)}
          className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-xs text-white"
        >
          <option>Info</option>
          <option>Warning</option>
          <option>Critical</option>
        </select>
        <button
          type="submit"
          className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs cursor-pointer"
        >
          Send Alert{alerts.length > 0 ? ` (${alerts.length} sent)` : ''}
        </button>
      </form>

      {/* Main 2-Column Command Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Incident Queue & Dispatch */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur p-6 space-y-5 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-emerald-400" />
              Shared GIS Incident Queue
            </h3>
            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-800 text-slate-300">
              {incidents.length} Active Records
            </span>
          </div>

          {/* Queue List */}
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {incidents.map((inc) => {
              const isSelected = selectedIncident?.id === inc.id;
              return (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => setSelectedId(inc.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/10 border-emerald-500/60 ring-1 ring-emerald-500/40'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-emerald-400">{inc.id}</span>
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-800 text-slate-200">
                        {inc.type}
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-cyan-300 border border-slate-700">
                      {inc.status}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-white mt-2 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {inc.location}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">{inc.yoloLabel}</p>
                </button>
              );
            })}
          </div>

          {/* Incident review + verification */}
          {selectedIncident && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Incident Review • {selectedIncident.id}
                </p>
                {selectedIncident.priority === 'SOS' && (
                  <span className="px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[11px] font-bold">
                    SOS
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-200">{selectedIncident.description}</p>
              <p className="text-[11px] text-slate-400 font-mono">
                {selectedIncident.lat}°N, {selectedIncident.lng}°E • AI: {selectedIncident.yoloLabel}
              </p>
              {selectedIncident.imageUrl && (
                <img
                  src={`${API_URL}${selectedIncident.imageUrl}`}
                  alt="Citizen upload"
                  className="h-32 rounded-lg border border-slate-800 object-cover"
                />
              )}
              {selectedIncident.status === 'Reported' && (
                <button
                  type="button"
                  onClick={() => onVerify(selectedIncident.id)}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verify Report
                </button>
              )}
            </div>
          )}

          {/* Haversine Dispatch Form */}
          {selectedIncident && (
            <form
              onSubmit={handleDispatchSubmit}
              className="rounded-xl border border-slate-800 bg-slate-950/90 p-5 space-y-4"
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <Send className="w-3.5 h-3.5" />
                Haversine Nearest-Responder Dispatch for {selectedIncident.id}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    Assign Rescue Unit (Sorted by Distance)
                  </label>
                  <select
                    value={selectedTeamId}
                    onChange={(e) => setSelectedTeamId(e.target.value)}
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">Auto-select nearest available unit</option>
                    {sortedTeams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} — {t.distance.toFixed(2)} km ({t.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    Link Target Hospital (MSCC Beds)
                  </label>
                  <select
                    value={selectedHospitalId}
                    onChange={(e) => setSelectedHospitalId(e.target.value)}
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">Auto-select nearest hospital</option>
                    {sortedHospitals.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.distance.toFixed(1)} km | Trauma: {h.trauma}, ICU: {h.icu})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
              >
                <Truck className="w-4 h-4" />
                Dispatch Rescue Team & Alert Hospital
              </button>
            </form>
          )}
        </div>

        {/* Right 5 Cols: LSTM vs XGBoost Flood Risk Chart */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur p-6 flex flex-col justify-between space-y-5 shadow-xl">
          <div>
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-cyan-400" />
              Short-Term Flood Risk (LSTM vs. XGBoost)
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Zone-level flood risk index (%) from historical rainfall & river-gauge sequences.
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={FLOOD_RISK_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="horizon" stroke="#94a3b8" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Line
                  type="monotone"
                  dataKey="lstm"
                  name="LSTM Risk %"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#38bdf8' }}
                />
                <Line
                  type="monotone"
                  dataKey="xgboost"
                  name="XGBoost Risk %"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#10b981' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-200/90 leading-relaxed">
              <strong className="text-amber-300">Academic Scope Boundary:</strong> Forecasting models are evaluated strictly on historical flood data. Earthquakes and landslides are handled via GIS coordination & damage review context.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}