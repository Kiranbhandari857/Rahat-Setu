import { Building2, BedDouble, Activity, AlertCircle, CheckCircle2, Wind } from 'lucide-react';

export default function HospitalConsole({
  incidents,
  hospitals,
  onAdjustBed,
  onAdmitCasualties,
}) {
  // Hospital is informed as soon as the Control Room links it to an incident
  const incomingAlerts = incidents.filter(
    (inc) => inc.assignedHospitalId && inc.status !== 'Completed'
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Building2 className="w-6 h-6 text-rose-400" />
          Hospital MSCC (Medical Surge Capacity & Capability)
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Manage live Trauma, ICU, Ventilator, and General surge beds and admit incoming field triage casualties.
        </p>
      </div>

      {/* Hospital Capacity Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {hospitals.map((h) => (
          <div
            key={h.id}
            className="rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur p-6 space-y-4 shadow-xl"
          >
            <div>
              <h3 className="text-base font-semibold text-white">{h.name}</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                MSCC Live Surge Capacity • Updated {h.lastUpdated}
              </p>
            </div>

            <div className="space-y-3">
              {[
                { key: 'trauma', label: 'Trauma Bays', color: 'text-rose-400', Icon: BedDouble },
                { key: 'icu', label: 'ICU Beds', color: 'text-cyan-400', Icon: BedDouble },
                { key: 'ventilators', label: 'Ventilators', color: 'text-amber-400', Icon: Wind },
                { key: 'general', label: 'General Beds', color: 'text-emerald-400', Icon: BedDouble },
              ].map(({ key, label, color, Icon }) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-xl bg-slate-950/80 border border-slate-800 px-3.5 py-2.5"
                >
                  <span className="text-xs font-medium text-slate-300 flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 text-slate-500" />
                    {label}
                  </span>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onAdjustBed(h.id, key, -1)}
                      className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
                    >
                      −
                    </button>
                    <span className={`font-mono text-sm font-bold w-6 text-center ${color}`}>
                      {h[key] ?? 0}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAdjustBed(h.id, key, 1)}
                      className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Incoming Field Triage Alerts */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur p-6 space-y-4 shadow-xl">
        <h3 className="text-base font-semibold text-white flex items-center gap-2">
          <Activity className="w-5 h-5 text-amber-400" />
          Incoming Field Triage Alerts
        </h3>

        {incomingAlerts.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center">
            <AlertCircle className="w-6 h-6 text-slate-600 mx-auto mb-2" />
            <p className="text-xs text-slate-400">
              No incident linked to a hospital yet. Assign a team from the Control Room tab and it appears here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {incomingAlerts.map((inc) => {
              const targetHosp = hospitals.find((h) => h.id === inc.assignedHospitalId);
              return (
                <div
                  key={inc.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">
                      <span className="font-mono text-amber-300">{inc.id}</span> • {inc.type} ({inc.location})
                    </p>
                    <p className="text-xs text-amber-200/80 mt-0.5">
                      Target: <strong>{targetHosp?.name}</strong> • Incoming Casualties:{' '}
                      <strong>{inc.casualties}</strong> (Admitted: {inc.admitted || 0})
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={inc.casualties - (inc.admitted || 0) <= 0}
                    onClick={() => onAdmitCasualties(inc)}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Admit & Decrement Surge Beds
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