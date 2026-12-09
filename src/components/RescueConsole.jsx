import { useEffect, useState } from 'react';
import DehradunMap from './DehradunMap.jsx';
import { fetchRoadRoute } from '../utils/routing.js';
import {
  Truck,
  MapPin,
  Building2,
  Users,
  Navigation,
  Clock,
  ExternalLink,
  Plus,
  Minus,
} from 'lucide-react';

const LIFECYCLE_STAGES = ['En Route', 'On-Scene', 'Hospital Triage', 'Resolved'];

function MissionCard({ incident, team, hospital, onAdvanceStatus, onUpdateCasualties }) {
  const [dispatchRoute, setDispatchRoute] = useState(null);
  const [evacRoute, setEvacRoute] = useState(null);
  const [loadingRoute, setLoadingRoute] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadRoutes() {
      setLoadingRoute(true);
      const [leg1, leg2] = await Promise.all([
        team ? fetchRoadRoute(team, incident) : Promise.resolve(null),
        hospital ? fetchRoadRoute(incident, hospital) : Promise.resolve(null),
      ]);

      if (!active) return;
      setDispatchRoute(leg1);
      setEvacRoute(leg2);
      setLoadingRoute(false);
    }

    loadRoutes();
    return () => {
      active = false;
    };
  }, [
    incident.id,
    incident.lat,
    incident.lng,
    team?.id,
    team?.lat,
    team?.lng,
    hospital?.id,
    hospital?.lat,
    hospital?.lng,
  ]);

  const mapRoutes = [];
  if (dispatchRoute) {
    mapRoutes.push({
      ...dispatchRoute,
      color: '#38bdf8',
      dashArray: '8, 6',
      label: `Unit → Incident: ${dispatchRoute.distanceKm} km (~${dispatchRoute.durationMin} min)`,
    });
  }
  if (evacRoute) {
    mapRoutes.push({
      ...evacRoute,
      color: '#10b981',
      label: `Incident → Hospital: ${evacRoute.distanceKm} km (~${evacRoute.durationMin} min)`,
    });
  }

  // Build Google Maps multi-stop turn-by-turn navigation URL
  const buildGoogleMapsUrl = () => {
    const dest = hospital ? `${hospital.lat},${hospital.lng}` : `${incident.lat},${incident.lng}`;
    const params = new URLSearchParams({ api: '1', destination: dest, travelmode: 'driving' });

    if (team && hospital) {
      params.set('origin', `${team.lat},${team.lng}`);
      params.set('waypoints', `${incident.lat},${incident.lng}`);
    } else if (team) {
      params.set('origin', `${team.lat},${team.lng}`);
    }
    return `https://www.google.com/maps/dir/?${params.toString()}`;
  };

  const totalKm = ((dispatchRoute?.distanceKm || 0) + (evacRoute?.distanceKm || 0)).toFixed(2);
  const totalMin = (dispatchRoute?.durationMin || 0) + (evacRoute?.durationMin || 0);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/85 backdrop-blur p-6 shadow-xl space-y-5">
      {/* Top Row: Incident Title + Status Badge + Google Maps Link */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white">
            <span className="text-emerald-400 font-mono">{incident.id}</span> • {incident.type}
          </h3>
          <p className="text-xs text-slate-300 flex items-center gap-1.5 mt-1">
            <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            {incident.location} ({incident.lat}°N, {incident.lng}°E)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={buildGoogleMapsUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-semibold transition-colors"
          >
            <Navigation className="w-3.5 h-3.5" />
            Open in Google Maps
            <ExternalLink className="w-3 h-3" />
          </a>

          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/15 border border-sky-500/40 text-sky-300">
            {incident.status}
          </span>
        </div>
      </div>

      {/* Assigned Unit & Target Hospital with Road Distance + ETA */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Assigned Unit (Leg 1: To Scene)
            </span>
            {dispatchRoute && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/30 text-sky-300 font-mono text-[11px] font-semibold">
                {dispatchRoute.distanceKm} km • <Clock className="w-3 h-3" />{' '}
                {dispatchRoute.durationMin} min
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-white">
            {team ? team.name : 'Awaiting Unit Assignment'}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Building2 className="w-3 h-3 text-rose-400" />
              Target Hospital (Leg 2: Evacuation)
            </span>
            {evacRoute && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[11px] font-semibold">
                {evacRoute.distanceKm} km • <Clock className="w-3 h-3" /> {evacRoute.durationMin}{' '}
                min
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-white">
            {hospital ? hospital.name : 'Nearest Hospital Auto-Routing'}
          </p>
        </div>
      </div>

      {/* Interactive Road Route Map */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold uppercase tracking-wider text-slate-400">
            Live Road Corridor &amp; Route Tracking
          </span>
          <span className="font-mono text-slate-300">
            {loadingRoute
              ? 'Calculating mountain road route...'
              : `Total Mission Corridor: ${totalKm} km (~${totalMin} min driving)`}
          </span>
        </div>

        <DehradunMap
          incidents={[incident]}
          teams={team ? [team] : []}
          hospitals={hospital ? [hospital] : []}
          routes={mapRoutes}
          height="h-72"
        />
      </div>

      {/* Field Casualties Logged */}
      <div className="flex items-center justify-between p-4 rounded-xl bg-slate-950/90 border border-slate-800">
        <div className="flex items-center gap-3">
          <Users className="w-5 h-5 text-amber-400" />
          <div>
            <p className="text-sm font-semibold text-white">Field Casualties Logged</p>
            <p className="text-[11px] text-slate-400">Syncs directly to Hospital Emergency Intake</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onUpdateCasualties(incident.id, -1)}
            className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="w-6 text-center font-mono text-base font-bold text-white">
            {incident.casualties || 0}
          </span>
          <button
            type="button"
            onClick={() => onUpdateCasualties(incident.id, 1)}
            className="w-7 h-7 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Update Mission Lifecycle */}
      <div className="space-y-2.5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Update Mission Lifecycle
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {LIFECYCLE_STAGES.map((stage) => {
            const isCurrent = incident.status === stage;
            return (
              <button
                type="button"
                key={stage}
                onClick={() => onAdvanceStatus(incident.id, stage)}
                className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-md'
                    : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                {stage}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function RescueConsole({
  incidents = [],
  teams = [],
  hospitals = [],
  onAdvanceStatus,
  onUpdateCasualties,
}) {
  const activeMissions = incidents.filter((inc) => inc.status !== 'Resolved');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
            <Truck className="w-6 h-6 text-emerald-400" />
            Field Rescue Operations Console
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time road route tracking, ETA telemetry, and on-scene casualty triage logging.
          </p>
        </div>

        <span className="px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
          {activeMissions.length} Active Missions
        </span>
      </div>

      {activeMissions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-300">No Active Rescue Missions</p>
          <p className="text-xs text-slate-400">
            Submit an incident in Citizen Portal and assign a unit in Control Room to launch route
            tracking.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {activeMissions.map((inc) => {
            const team = teams.find((t) => t.id === inc.assignedTeamId) || teams[0];
            const hospital =
              hospitals.find((h) => h.id === inc.assignedHospitalId) || hospitals[0];

            return (
              <MissionCard
                key={inc.id}
                incident={inc}
                team={team}
                hospital={hospital}
                onAdvanceStatus={onAdvanceStatus}
                onUpdateCasualties={onUpdateCasualties}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}