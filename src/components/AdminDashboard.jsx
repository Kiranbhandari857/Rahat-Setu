import { useState, useMemo } from 'react';
import DehradunMap from './DehradunMap.jsx';
import {
  ShieldAlert,
  ShieldCheck,
  Radio,
  Truck,
  Building2,
  MapPin,
  Send,
  CheckCircle2,
  Clock,
  Eye,
  X,
  ImageOff,
  Activity,
  Users,
} from 'lucide-react';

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

export default function AdminDashboard({
  incidents = [],
  teams = [],
  hospitals = [],
  onDispatch,
}) {
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);
  const [teamSelections, setTeamSelections] = useState({});
  const [hospitalSelections, setHospitalSelections] = useState({});
  const [lightboxIncident, setLightboxIncident] = useState(null);

  const activeIncidents = useMemo(
    () => incidents.filter((inc) => inc.status !== 'Resolved'),
    [incidents]
  );

  const availableTeams = useMemo(
    () => teams.filter((t) => t.status === 'Available'),
    [teams]
  );

  const totalEmergencyBeds = useMemo(
    () => hospitals.reduce((sum, h) => sum + (h.trauma || 0), 0),
    [hospitals]
  );

  // Dynamic, bounded (0-100%) Sector Risk Index based on active incident severity & verification
  const riskMetrics = useMemo(() => {
    if (activeIncidents.length === 0) {
      return { percent: 0, level: 'Low', color: 'text-emerald-400' };
    }
    const rawScore = activeIncidents.reduce((acc, inc) => {
      const base = inc.severity === 'Critical' ? 28 : 18;
      const verifiedBoost = inc.yoloDetected ? 6 : 0;
      const unaddressedBoost = inc.status === 'Reported' ? 6 : 0;
      return acc + base + verifiedBoost + unaddressedBoost;
    }, 0);

    const percent = Math.min(100, Math.max(0, rawScore));
    if (percent >= 70) return { percent, level: 'Critical', color: 'text-rose-400' };
    if (percent >= 35) return { percent, level: 'Elevated', color: 'text-amber-400' };
    return { percent, level: 'Moderate', color: 'text-cyan-400' };
  }, [activeIncidents]);

  const handleTriggerDispatch = (inc) => {
    const sortedHosp = [...hospitals].sort(
      (a, b) => haversineKm(inc.lat, inc.lng, a.lat, a.lng) - haversineKm(inc.lat, inc.lng, b.lat, b.lng)
    );
    const chosenTeamId = teamSelections[inc.id] || availableTeams[0]?.id || teams[0]?.id;
    const chosenHospId = hospitalSelections[inc.id] || sortedHosp[0]?.id || hospitals[0]?.id;

    if (!chosenTeamId || !chosenHospId) return;
    onDispatch(inc.id, chosenTeamId, chosenHospId);
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Active Incidents
          </p>
          <p className="text-2xl font-bold text-white mt-1">{activeIncidents.length}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {incidents.length} total logged today
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Available Rescue Units
          </p>
          <p className="text-2xl font-bold text-sky-400 mt-1">
            {availableTeams.length}{' '}
            <span className="text-sm font-normal text-slate-500">/ {teams.length}</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">SDRF &amp; NDRF ready</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Emergency Beds Ready
          </p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">{totalEmergencyBeds}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Across {hospitals.length} hospitals</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Sector Risk Index
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <p className={`text-2xl font-bold ${riskMetrics.color}`}>{riskMetrics.percent}%</p>
            <span className={`text-xs font-semibold ${riskMetrics.color}`}>
              ({riskMetrics.level})
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Weighted by active severity &amp; YOLO checks
          </p>
        </div>
      </div>

      {/* Main 12-Col Layout: GIS Map + Incident Dispatch Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 5 Cols: Shared GIS Map & Unit Readiness */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-400" />
                Uttarakhand Shared Tactical GIS
              </h3>
              <span className="text-[11px] text-slate-400">Click marker to highlight</span>
            </div>

            <DehradunMap
              incidents={incidents}
              hospitals={hospitals}
              teams={teams}
              selectedIncidentId={selectedIncidentId}
              onSelectIncident={setSelectedIncidentId}
              height="h-80"
            />
          </div>

          {/* Rescue Units Status */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Truck className="w-4 h-4 text-sky-400" />
              Field Response Units
            </h3>
            <div className="space-y-2">
              {teams.map((t) => {
                const isAvail = t.status === 'Available';
                return (
                  <div
                    key={t.id}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800"
                  >
                    <div>
                      <p className="text-xs font-semibold text-white">{t.name}</p>
                      <p className="text-[10px] font-mono text-slate-500">
                        {t.lat}°N, {t.lng}°E
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        isAvail
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                          : 'bg-purple-500/15 border-purple-500/30 text-purple-300'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 7 Cols: Live Incident Queue with Photo Evidence & YOLOv8n Badges */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-rose-400" />
                Live Incident Queue &amp; Dispatch
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Inspect citizen photo evidence, YOLOv8n verification status, and assign units
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-slate-800 text-xs font-semibold text-slate-200">
              {incidents.length} Reports
            </span>
          </div>

          {incidents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-10 text-center space-y-1.5">
              <p className="text-sm font-semibold text-slate-300">No Incidents Reported Yet</p>
              <p className="text-xs text-slate-500">
                New reports submitted in Citizen Portal will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {incidents.map((inc) => {
                const isSelected = inc.id === selectedIncidentId;
                const sortedHospitals = [...hospitals]
                  .map((h) => ({
                    ...h,
                    distance: haversineKm(inc.lat, inc.lng, h.lat, h.lng),
                  }))
                  .sort((a, b) => a.distance - b.distance);

                const assignedTeam = teams.find((t) => t.id === inc.assignedTeamId);
                const assignedHosp = hospitals.find((h) => h.id === inc.assignedHospitalId);

                return (
                  <div
                    key={inc.id}
                    onClick={() => setSelectedIncidentId(inc.id)}
                    className={`rounded-xl border p-4 transition-all space-y-3.5 ${
                      isSelected
                        ? 'bg-slate-950 border-emerald-500/60 ring-1 ring-emerald-500/30'
                        : 'bg-slate-950/85 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {/* Header Row */}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-emerald-400">
                            {inc.id}
                          </span>
                          <h4 className="text-sm font-bold text-white">{inc.type}</h4>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                              inc.severity === 'Critical'
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            }`}
                          >
                            {inc.severity || 'High'}
                          </span>
                        </div>

                        <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          {inc.location} ({inc.lat}°N, {inc.lng}°E)
                          {inc.timestamp && (
                            <span className="inline-flex items-center gap-1 text-slate-500 ml-1">
                              • <Clock className="w-3 h-3" /> {inc.timestamp}
                            </span>
                          )}
                        </p>
                      </div>

                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-200 border border-slate-700">
                        {inc.status}
                      </span>
                    </div>

                    {/* Uploaded Photo Evidence + YOLOv8n Verification Badge */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5 p-3 rounded-xl bg-slate-900/90 border border-slate-800/90">
                      {inc.imageUrl ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightboxIncident(inc);
                          }}
                          className="relative group w-full sm:w-28 h-20 rounded-lg overflow-hidden border border-slate-700 shrink-0 cursor-pointer"
                          title="Click to inspect full-size photo"
                        >
                          <img
                            src={inc.imageUrl}
                            alt={`${inc.type} evidence`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <span className="absolute inset-0 bg-slate-950/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1 text-[11px] font-semibold text-white">
                            <Eye className="w-3.5 h-3.5" /> Inspect
                          </span>
                        </button>
                      ) : (
                        <div className="w-full sm:w-28 h-20 rounded-lg border border-dashed border-slate-800 bg-slate-950/60 flex flex-col items-center justify-center text-slate-500 shrink-0">
                          <ImageOff className="w-4 h-4 mb-1" />
                          <span className="text-[10px]">No Photo</span>
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1.5">
                        {/* YOLOv8n Status Pill */}
                        <div
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-semibold ${
                            inc.yoloDetected
                              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                              : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                          }`}
                        >
                          {inc.yoloDetected ? (
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span className="truncate">
                            {inc.yoloLabel ||
                              (inc.yoloDetected
                                ? 'YOLOv8n Verified'
                                : 'Pending Visual Verification')}
                          </span>
                        </div>

                        {inc.description ? (
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {inc.description}
                          </p>
                        ) : (
                          <p className="text-xs text-slate-500 italic">
                            No additional situation notes provided.
                          </p>
                        )}

                        {inc.casualties > 0 && (
                          <p className="text-[11px] font-semibold text-amber-300 flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" /> {inc.casualties} Field Casualties
                            Logged
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Dispatch Controls (Shown for un-dispatched Reported incidents) */}
                    {inc.status === 'Reported' ? (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-1"
                      >
                        <select
                          value={teamSelections[inc.id] || availableTeams[0]?.id || teams[0]?.id || ''}
                          onChange={(e) =>
                            setTeamSelections((prev) => ({ ...prev, [inc.id]: e.target.value }))
                          }
                          className="sm:col-span-4 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                        >
                          {teams.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name} ({t.status})
                            </option>
                          ))}
                        </select>

                        <select
                          value={
                            hospitalSelections[inc.id] || sortedHospitals[0]?.id || ''
                          }
                          onChange={(e) =>
                            setHospitalSelections((prev) => ({
                              ...prev,
                              [inc.id]: e.target.value,
                            }))
                          }
                          className="sm:col-span-5 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                        >
                          {sortedHospitals.map((h) => (
                            <option key={h.id} value={h.id}>
                              {h.name} ({h.distance.toFixed(1)} km • {h.trauma} Beds)
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => handleTriggerDispatch(inc)}
                          className="sm:col-span-3 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Dispatch
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-300 border-t border-slate-800/80">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          Unit: <b>{assignedTeam?.name || inc.assignedTeamId}</b>
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-rose-400" />
                          Hospital: <b>{assignedHosp?.name || inc.assignedHospitalId}</b>
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Full-Size Evidence Inspection Lightbox Modal */}
      {lightboxIncident && (
        <div
          onClick={() => setLightboxIncident(null)}
          className="fixed inset-0 z-[1000] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-2xl w-full rounded-2xl border border-slate-700 bg-slate-900 overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
              <div>
                <h4 className="text-sm font-bold text-white">
                  {lightboxIncident.id} • {lightboxIncident.type}
                </h4>
                <p className="text-xs text-slate-400">{lightboxIncident.location}</p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIncident(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-950 flex items-center justify-center max-h-[70vh] overflow-hidden">
              <img
                src={lightboxIncident.imageUrl}
                alt="Full-size hazard evidence"
                className="w-full h-auto max-h-[70vh] object-contain"
              />
            </div>

            <div className="px-5 py-3.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md border text-xs font-semibold ${
                  lightboxIncident.yoloDetected
                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                    : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                }`}
              >
                {lightboxIncident.yoloDetected ? (
                  <ShieldCheck className="w-4 h-4" />
                ) : (
                  <ShieldAlert className="w-4 h-4" />
                )}
                {lightboxIncident.yoloLabel}
              </span>
              <span className="text-xs font-mono text-slate-400">
                {lightboxIncident.lat}°N, {lightboxIncident.lng}°E
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}