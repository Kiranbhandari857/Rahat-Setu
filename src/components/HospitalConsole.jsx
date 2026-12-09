import {
  Building2,
  Activity,
  HeartPulse,
  Wind,
  BedDouble,
  CheckCircle2,
  Plus,
  Minus,
} from 'lucide-react';

const BED_ROWS = [
  { key: 'trauma', label: 'Emergency Beds', color: 'text-rose-400', icon: HeartPulse },
  { key: 'icu', label: 'ICU Beds', color: 'text-cyan-400', icon: Activity },
  { key: 'ventilators', label: 'Ventilators', color: 'text-amber-400', icon: Wind },
  { key: 'general', label: 'General Beds', color: 'text-emerald-400', icon: BedDouble },
];

export default function HospitalConsole({
  incidents = [],
  hospitals = [],
  onAdjustBed,
  onAdmitCasualties,
}) {
  const incomingAlerts = incidents.filter(
    (inc) => inc.assignedHospitalId && inc.status !== 'Resolved'
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
          <Building2 className="w-6 h-6 text-rose-400" />
          Hospital Emergency Bed Capacity
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Manage live Emergency, ICU, Ventilator, and General surge beds and admit incoming field
          triage casualties.
        </p>
      </div>

      {/* Hospital Capacity Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {hospitals.map((h) => (
          <div
            key={h.id}
            className="rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur p-6 shadow-xl space-y-4"
          >
            <div>
              <h3 className="text-base font-bold text-white">{h.name}</h3>
              <p className="text-xs text-slate-400 mt-0.5">Live Emergency Surge Capacity</p>
            </div>

            <div className="space-y-2.5">
              {BED_ROWS.map((row) => {
                const Icon = row.icon;
                const count = h[row.key] ?? 0;
                return (
                  <div
                    key={row.key}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800"
                  >
                    <span className="flex items-center gap-2 text-xs font-medium text-slate-300">
                      <Icon className="w-4 h-4 text-slate-500" />
                      {row.label}
                    </span>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onAdjustBed(h.id, row.key, -1)}
                        className="w-6 h-6 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                        aria-label={`Decrease ${row.label}`}
                      >
                        <Minus className="w-3 h-3" />
                      </button>

                      <span className={`w-6 text-center font-mono text-sm font-bold ${row.color}`}>
                        {count}
                      </span>

                      <button
                        type="button"
                        onClick={() => onAdjustBed(h.id, row.key, 1)}
                        className="w-6 h-6 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                        aria-label={`Increase ${row.label}`}
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Incoming Field Triage Alerts */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur p-6 shadow-xl space-y-4">
        <h3 className="text-base font-semibold text-white flex items-center gap-2">
          <Activity className="w-5 h-5 text-amber-400" />
          Incoming Field Triage Alerts
        </h3>

        {incomingAlerts.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-800 rounded-xl">
            No active incoming triage casualties assigned to hospitals.
          </p>
        ) : (
          <div className="space-y-3">
            {incomingAlerts.map((inc) => {
              const targetHospital = hospitals.find((h) => h.id === inc.assignedHospitalId);
              return (
                <div
                  key={inc.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30"
                >
                  <div>
                    <p className="text-sm font-bold text-amber-300">
                      {inc.id} • {inc.type} ({inc.location})
                    </p>
                    <p className="text-xs text-slate-300 mt-1">
                      Target: {targetHospital?.name || inc.assignedHospitalId} • Incoming
                      Casualties: {inc.casualties || 0}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAdmitCasualties(inc)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Admit &amp; Decrement Surge Beds
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}