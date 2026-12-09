import { useState, useEffect } from 'react';
import Navbar from './components/Navbar.jsx';
import CitizenPortal from './components/CitizenPortal.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import RescueConsole from './components/RescueConsole.jsx';
import HospitalConsole from './components/HospitalConsole.jsx';
import { socket } from './socket';
import { INITIAL_TEAMS, INITIAL_HOSPITALS } from './data/mockData.js';

export default function App() {
  const [activeRole, setActiveRole] = useState('Citizen');
  const [incidents, setIncidents] = useState([]);
  const [teams, setTeams] = useState(INITIAL_TEAMS);
  const [hospitals, setHospitals] = useState(INITIAL_HOSPITALS);
  const [events, setEvents] = useState([
    'Ready • Waiting for real-time server or local report',
  ]);

  const logEvent = (msg) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setEvents((prev) => [`${time} ${msg}`, ...prev.slice(0, 7)]);
  };

  useEffect(() => {
    const onConnect = () => {
      logEvent('[Socket.IO] Connected to Rahat Setu Real-Time Server');
    };

    const onDisconnect = () => {
      logEvent('[Offline Mode] Server disconnected — running locally');
    };

    const onStateUpdate = ({ incidents, teams, hospitals, log }) => {
      if (incidents) setIncidents(incidents);
      if (teams) setTeams(teams);
      if (hospitals) setHospitals(hospitals);
      if (log) setEvents((prev) => [log, ...prev.slice(0, 7)]);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('state:update', onStateUpdate);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('state:update', onStateUpdate);
    };
  }, []);

  // 1. Citizen submits a new multi-hazard report (UPDATED SECTION)
  const handleCreateIncident = ({
    type,
    location,
    lat,
    lng,
    description,
    visionPreview,
    yoloDetected,
    yoloLabel,
    imageUrl,
  }) => {
    const newId = `INC-${101 + incidents.length}`;
    const isCritical =
      type === 'Earthquake' ||
      type === 'Cloudburst / Flash Flood' ||
      type === 'Avalanche / Snow Trap';

    if (socket.connected) {
      socket.emit('incident:create', {
        type,
        location: location || 'Uttarakhand Sector',
        lat,
        lng,
        description,
        visionPreview,
        yoloDetected: yoloDetected ?? Boolean(visionPreview),
        yoloLabel,
        imageUrl,
      });
    } else {
      const newIncident = {
        id: newId,
        type,
        location: location || 'Uttarakhand Sector',
        lat,
        lng,
        severity: isCritical ? 'Critical' : 'High',
        description: description || '',
        status: 'Reported',
        casualties: 0,
        imageUrl: imageUrl || null,
        yoloDetected: yoloDetected ?? Boolean(imageUrl),
        yoloLabel:
          yoloLabel || (imageUrl ? 'Photo Evidence Attached' : 'No Photo Attached'),
        assignedTeamId: null,
        assignedHospitalId: null,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setIncidents((prev) => [newIncident, ...prev]);
      logEvent(`[Local] New ${type} report ${newId} created`);
    }
    return newId;
  };

  // 2. Control Room dispatches rescue team & alerts hospital
  const handleDispatch = (incidentId, teamId, hospitalId) => {
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === incidentId
          ? { ...inc, status: 'Dispatched', assignedTeamId: teamId, assignedHospitalId: hospitalId }
          : inc
      )
    );
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, status: 'Deployed' } : t))
    );
    logEvent(`[Dispatch] ${incidentId} assigned to ${teamId}`);

    if (socket.connected) {
      socket.emit('incident:dispatch', { incidentId, teamId, hospitalId });
    }
  };

  // 3. Rescue team updates mission lifecycle status (En Route, On-Scene, Hospital Triage, Resolved)
  const handleAdvanceStatus = (incidentId, nextStatus) => {
    setIncidents((prev) =>
      prev.map((inc) => (inc.id === incidentId ? { ...inc, status: nextStatus } : inc))
    );

    if (nextStatus === 'Resolved') {
      const target = incidents.find((i) => i.id === incidentId);
      if (target?.assignedTeamId) {
        setTeams((prev) =>
          prev.map((t) => (t.id === target.assignedTeamId ? { ...t, status: 'Available' } : t))
        );
      }
    }
    logEvent(`[Rescue] ${incidentId} status updated to ${nextStatus}`);

    if (socket.connected) {
      socket.emit('incident:status', { incidentId, status: nextStatus });
    }
  };

  // 4. Rescue team updates casualty count
  const handleUpdateCasualties = (incidentId, delta) => {
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === incidentId
          ? { ...inc, casualties: Math.max(0, (inc.casualties || 0) + delta) }
          : inc
      )
    );
    logEvent(`[Triage] ${incidentId} casualty count updated`);
  };

  // 5. Hospital adjusts emergency surge beds manually
  const handleAdjustBed = (hospitalId, field, delta) => {
    setHospitals((prev) =>
      prev.map((h) =>
        h.id === hospitalId ? { ...h, [field]: Math.max(0, (h[field] || 0) + delta) } : h
      )
    );
    logEvent(`[Hospital] ${hospitalId} ${field.toUpperCase()} capacity updated`);

    if (socket.connected) {
      socket.emit('hospital:beds', { hospitalId, field, delta });
    }
  };

  // 6. Hospital admits incoming field casualties
  const handleAdmitCasualties = (inc) => {
    if (!inc.assignedHospitalId || (inc.casualties || 0) <= 0) return;

    setHospitals((prev) =>
      prev.map((h) =>
        h.id === inc.assignedHospitalId
          ? {
              ...h,
              trauma: Math.max(0, (h.trauma || 0) - 1),
              general: Math.max(0, (h.general || 0) - Math.max(0, inc.casualties - 1)),
            }
          : h
      )
    );
    logEvent(`[Hospital] Admitted ${inc.casualties} casualties from ${inc.id}`);

    if (socket.connected) {
      socket.emit('hospital:beds', { hospitalId: inc.assignedHospitalId, field: 'trauma', delta: -1 });
      if (inc.casualties > 1) {
        socket.emit('hospital:beds', {
          hospitalId: inc.assignedHospitalId,
          field: 'general',
          delta: -(inc.casualties - 1),
        });
      }
    }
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