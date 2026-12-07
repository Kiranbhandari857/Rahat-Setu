import { Truck, MapPin, Building2, Users, CheckCircle2, Navigation } from 'lucide-react';

const STATUS_STEPS = ['Accepted', 'En Route', 'On Site', 'Completed'];

export default function RescueConsole({
  incidents,
  teams,
  hospitals,
  activeTeamId,
  setActiveTeamId,
  onAdvanceStatus,
  onUpdateCasualties,
}) {
  // A rescue team only sees incidents assigned to it
  const activeMissions = incidents.filter((inc) => inc.assignedTeamId === activeTeamId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Truck className="w-6 h-6 text-emerald-400" />
            Field Rescue Operations Console
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time mission status progression and on-scene casualty triage logging.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <select
            value={activeTeamId}
            onChange={(e) => setActiveTeamId(e.target.value)}
            className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
          >
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            {activeMissions.length} Assigned
          </span>
        </div>
      </div>

      {activeMissions.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-10 text-center">
          <Navigation className="w-8 h-8 text-slate-600 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-300">No incidents assigned to this team yet.</p>
          <p className="text-xs text-slate-500 mt-1">
            Assign this team from the Control Room tab and the mission appears here instantly.
          </p>
        </div>
      ) : (
        <div className={`grid gap-6 ${activeMissions.length === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
          {activeMissions.map((inc) => {
            const team = teams.find((t) => t.id === inc.assignedTeamId);
            const hospital = hospitals.find((h) => h.id === inc.assignedHospitalId);

            return (
              <div
                key={inc.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur p-6 space-y-5 shadow-xl"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-emerald-400">{inc.id}</span>
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-800 text-white">
                        {inc.type}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-white mt-1.5 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-rose-400" />
                      {inc.location}
                    </h3>
                    <p className="text-xs text-slate-300 mt-1">{inc.description}</p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {inc.priority === 'SOS' ? 'PRIORITY: SOS • ' : ''}AI: {inc.yoloLabel}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                    {inc.status}
                  </span>
                </div>

                {/* Assigned Team & Target Hospital */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400">Assigned Unit</p>
                    <p className="text-xs font-semibold text-white mt-1">{team?.name || 'Unassigned'}</p>
                  </div>
                  <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-rose-400" /> Target Hospital
                    </p>
                    <p className="text-xs font-semibold text-white mt-1">{hospital?.name || 'Pending'}</p>
                  </div>
                </div>

                {/* Casualty Counter */}
                <div className="flex items-center justify-between rounded-xl bg-slate-950/80 border border-slate-800 p-4">
                  <div className="flex items-center gap-2.5">
                    <Users className="w-5 h-5 text-amber-400" />
                    <div>
                      <p className="text-xs font-semibold text-white">Field Casualties Logged</p>
                      <p className="text-[11px] text-slate-400">Syncs directly to Hospital MSCC</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onUpdateCasualties(inc.id, -1)}
                      className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer"
                    >
                      −
                    </button>
                    <span className="font-mono text-lg font-bold text-amber-400 w-6 text-center">
                      {inc.casualties}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateCasualties(inc.id, 1)}
                      className="w-8 h-8 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Lifecycle Buttons */}
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 mb-2">
                    Update Mission Lifecycle
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {STATUS_STEPS.map((step) => {
                      const active = inc.status === step;
                      return (
                        <button
                          key={step}
                          type="button"
                          onClick={() => onAdvanceStatus(inc.id, step)}
                          className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                            active
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/20'
                              : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          {step === 'Completed' && active && (
                            <CheckCircle2 className="w-3 h-3 inline mr-1" />
                          )}
                          {step}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}