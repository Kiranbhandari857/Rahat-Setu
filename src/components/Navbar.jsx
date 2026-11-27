import { Shield, Radio, User, LayoutDashboard, Truck, Building2 } from 'lucide-react';

const ROLES = [
  { id: 'Citizen', label: 'Citizen Portal', icon: User },
  { id: 'Admin', label: 'Control Room', icon: LayoutDashboard },
  { id: 'Rescue', label: 'Rescue Team', icon: Truck },
  { id: 'Hospital', label: 'Hospital (MSCC)', icon: Building2 },
];

export default function Navbar({ activeRole, setActiveRole, latestEvent }) {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 p-[1px] shadow-lg shadow-emerald-500/20">
            <div className="w-full h-full rounded-xl bg-slate-950 flex items-center justify-center">
              <Shield className="w-5 h-5 text-emerald-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white">Rahat Setu</h1>
              <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                Live Ops
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Uttarakhand Multi-Hazard Coordination • YOLOv8n • Shared GIS
            </p>
          </div>
        </div>

        {/* Role Switcher */}
        <nav className="flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
          {ROLES.map(({ id, label, icon: Icon }) => {
            const active = activeRole === id;
            return (
              <button
                key={id}
                onClick={() => setActiveRole(id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-500 text-slate-950 font-semibold shadow-md shadow-emerald-500/25'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Live Socket.IO Ticker */}
      <div className="bg-slate-900/70 border-t border-slate-800/80 px-4 py-1.5">
        <div className="max-w-7xl mx-auto flex items-center gap-2.5 text-xs">
          <span className="flex items-center gap-1.5 text-emerald-400 font-semibold shrink-0">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            LIVE SYNC
          </span>
          <span className="text-slate-600">|</span>
          <Radio className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <p className="text-slate-300 truncate">{latestEvent}</p>
        </div>
      </div>
    </header>
  );
}