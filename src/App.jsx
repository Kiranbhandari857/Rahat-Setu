import { useState } from 'react';
import Navbar from './components/Navbar.jsx';
import CitizenPortal from './components/CitizenPortal.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import RescueConsole from './components/RescueConsole.jsx';
import HospitalConsole from './components/HospitalConsole.jsx';
import {
  HAZARD_META,
  INITIAL_INCIDENTS,
  INITIAL_TEAMS,
  INITIAL_HOSPITALS,
} from './data/mockData.js';

export default function App() {
  const [activeRole, setActiveRole] = useState('Citizen');
  const [incidents, setIncidents] = useState(INITIAL_INCIDENTS);
  const [teams, setTeams] = useState(INITIAL_TEAMS);
  const [hospitals, setHospitals] = useState(INITIAL_HOSPITALS);
  const [events, setEvents] = useState([
    '10:22 AM [Socket.IO] INC-102 assigned to SDRF Fire Unit-4 & Max Super Speciality',
    '10:14 AM [FastAPI/YOLOv8n] INC-101 verified: flood_water_inundation (0.91)',
  ]);

  const logEvent = (msg) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setEvents((prev) => [`${time} ${msg}`, ...prev.slice(0, 7)]);
  };

  // Citizen submits a new multi-hazard report
  const handleCreateIncident = ({ type, location, lat, lng, description, visionPreview }) => {
    const meta = HAZARD_META[type];
    const newId = `INC-${101 + incidents.length}`;
    const newInc = {
      id: newId,
      type,
      location: location || 'GPS Captured Zone',
      lat,
      lng,
      severity: type === 'Earthquake' || type === 'Forest Fire' ? 'Critical' : 'High',
      description: description || `Citizen-reported ${type.toLowerCase()} hazard requiring assessment.`,
      status: 'Reported',
      assignedTeamId: null,
      assignedHospitalId: null,
      casualties: 0,
      yoloDetected: meta.yoloSupported && visionPreview,
      yoloLabel: meta.yoloSupported
        ? `${meta.yoloClass} (${Math.round(meta.confidence * 100)}%)`
        : 'Visual Review Context Only (Non-Evaluated Class)',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setIncidents((prev) => [newInc, ...prev]);
    logEvent(`[Socket.IO] New ${type} report ${newId} broadcast to Control Room`);
    return newId;
  };

  // Control Room dispatches rescue team & alerts hospital
  const handleDispatch = (incidentId, teamId, hospitalId) => {
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === incidentId
          ? { ...inc, status: 'Assigned', assignedTeamId: teamId, assignedHospitalId: hospitalId }
          : inc
      )
    );
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, status: 'Deployed' } : t))
    );
    const teamName = teams.find((t) => t.id === teamId)?.name;
    const hospName = hospitals.find((h) => h.id === hospitalId)?.name;
    logEvent(`[Dispatch] ${incidentId} → ${teamName} & ${hospName}`);
  };

  // Rescue team advances incident status
  const handleAdvanceStatus = (incidentId, nextStatus) => {
    setIncidents((prev) =>
      prev.map((inc) => (inc.id === incidentId ? { ...inc, status: nextStatus } : inc))
    );
    if (nextStatus === 'Resolved') {
      const inc = incidents.find((i) => i.id === incidentId);
      if (inc?.assignedTeamId) {
        setTeams((prev) =>
          prev.map((t) => (t.id === inc.assignedTeamId ? { ...t, status: 'Available' } : t))
        );
      }
    }
    logEvent(`[Rescue] ${incidentId} status updated to ${nextStatus}`);
  };

  // Rescue team updates casualty count
  const handleUpdateCasualties = (incidentId, delta) => {
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === incidentId ? { ...inc, casualties: Math.max(0, inc.casualties + delta) } : inc
      )
    );
    logEvent(`[Triage] ${incidentId} casualty count updated`);
  };

  // Hospital adjusts MSCC surge beds manually
  const handleAdjustBed = (hospitalId, field, delta) => {
    setHospitals((prev) =>
      prev.map((h) => (h.id === hospitalId ? { ...h, [field]: Math.max(0, h[field] + delta) } : h))
    );
    logEvent(`[MSCC] Hospital ${hospitalId} ${field.toUpperCase()} capacity synced`);
  };

  // Hospital admits incoming field casualties
  const handleAdmitCasualties = (inc) => {
    if (!inc.assignedHospitalId || inc.casualties <= 0) return;
    setHospitals((prev) =>
      prev.map((h) =>
        h.id === inc.assignedHospitalId
          ? {
              ...h,
              trauma: Math.max(0, h.trauma - 1),
              general: Math.max(0, h.general - Math.max(0, inc.casualties - 1)),
            }
          : h
      )
    );
    logEvent(`[Hospital] Admitted ${inc.casualties} casualties from ${inc.id}`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar
        activeRole={activeRole}
        setActiveRole={setActiveRole}
        latestEvent={events[0]}
      />

      <main className="w-full max-w-7xl mx-auto px-4 py-6">
        {activeRole === 'Citizen' && (
          <CitizenPortal
            incidents={incidents}
            hospitals={hospitals}
            onCreateIncident={handleCreateIncident}
          />
        )}
        {activeRole === 'Admin' && (
          <AdminDashboard
            incidents={incidents}
            teams={teams}
            hospitals={hospitals}
            onDispatch={handleDispatch}
          />
        )}
        {activeRole === 'Rescue' && (
          <RescueConsole
            incidents={incidents}
            teams={teams}
            hospitals={hospitals}
            onAdvanceStatus={handleAdvanceStatus}
            onUpdateCasualties={handleUpdateCasualties}
          />
        )}
        {activeRole === 'Hospital' && (
          <HospitalConsole
            incidents={incidents}
            hospitals={hospitals}
            onAdjustBed={handleAdjustBed}
            onAdmitCasualties={handleAdmitCasualties}
          />
        )}
      </main>
    </div>
  );
}