import { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import Navbar from './components/Navbar.jsx';
import CitizenPortal from './components/CitizenPortal.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import RescueConsole from './components/RescueConsole.jsx';
import HospitalConsole from './components/HospitalConsole.jsx';
import { api, API_URL } from './api.js';

export default function App() {
  const [activeRole, setActiveRole] = useState('Citizen');
  const [incidents, setIncidents] = useState([]);
  const [teams, setTeams] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [events, setEvents] = useState([]);
  const [activeTeamId, setActiveTeamId] = useState('RT-01'); // which rescue team's console is open
  const [status, setStatus] = useState('loading'); // loading | ready | error

  const loadState = useCallback(async () => {
    try {
      const s = await api.get('/api/state');
      setIncidents(s.incidents);
      setTeams(s.teams);
      setHospitals(s.hospitals);
      setAlerts(s.alerts);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);

  // Initial load + real-time Socket.IO subscriptions
  useEffect(() => {
    loadState();
    const socket = io(API_URL);
    socket.on('connect', loadState);
    socket.on('incident:new', (inc) =>
      setIncidents((prev) => (prev.some((i) => i.id === inc.id) ? prev : [inc, ...prev]))
    );
    socket.on('incident:updated', (inc) =>
      setIncidents((prev) => prev.map((i) => (i.id === inc.id ? inc : i)))
    );
    socket.on('team:updated', (t) => setTeams((prev) => prev.map((x) => (x.id === t.id ? t : x))));
    socket.on('hospital:updated', (h) => setHospitals((prev) => prev.map((x) => (x.id === h.id ? h : x))));
    socket.on('alert:new', (a) => setAlerts((prev) => [a, ...prev].slice(0, 10)));
    socket.on('event:log', (line) => setEvents((prev) => [line, ...prev].slice(0, 8)));
    socket.on('event:history', (lines) => setEvents(lines));
    socket.on('state:reset', loadState);
    return () => socket.disconnect();
  }, [loadState]);

  // Shows a message instead of crashing when the API rejects an action
  const run = async (fn) => {
    try {
      return await fn();
    } catch (err) {
      alert(err.message);
      return null;
    }
  };

  /* ---------- Citizen ---------- */
  const handleCreateIncident = async ({ type, location, lat, lng, description, imageFile, priority }) => {
    const form = new FormData();
    form.append('type', type);
    form.append('locationName', location || 'GPS Captured Zone');
    form.append('lat', lat);
    form.append('lng', lng);
    form.append('description', description || '');
    form.append('priority', priority || 'Normal');
    if (imageFile) form.append('image', imageFile);
    const created = await api.postForm('/api/incidents', form); // throws on error, Citizen form shows it
    return created.id;
  };

  /* ---------- Control Room ---------- */
  const handleVerify = (incidentId) => run(() => api.patch(`/api/incidents/${incidentId}/verify`));

  const handleDispatch = async (incidentId, teamId, hospitalId) => {
    const res = await run(() => api.post(`/api/incidents/${incidentId}/assign`, { teamId, hospitalId }));
    return !!res;
  };

  const handleSendAlert = async (message, severity) => {
    const res = await run(() => api.post('/api/alerts', { message, severity }));
    return !!res;
  };

  /* ---------- Rescue ---------- */
  const handleAdvanceStatus = (incidentId, nextStatus) =>
    run(() => api.patch(`/api/incidents/${incidentId}/status`, { status: nextStatus }));

  const handleUpdateCasualties = (incidentId, delta) =>
    run(() => api.patch(`/api/incidents/${incidentId}/casualties`, { delta }));

  /* ---------- Hospital ---------- */
  const handleAdjustBed = (hospitalId, field, delta) =>
    run(() => api.patch(`/api/hospitals/${hospitalId}/beds`, { field, delta }));

  const handleAdmitCasualties = (inc) => run(() => api.post(`/api/incidents/${inc.id}/admit`));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar
        activeRole={activeRole}
        setActiveRole={setActiveRole}
        latestEvent={events[0] || 'Connecting to Rahat Setu server…'}
      />

      <main className="w-full max-w-7xl mx-auto px-4 py-6">
        {status === 'error' && (
          <div className="mb-6 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            Cannot reach the backend at <span className="font-mono">{API_URL}</span>. Start it with{' '}
            <span className="font-mono">cd server &amp;&amp; npm run dev</span> (MongoDB must be running).
          </div>
        )}

        {status === 'ready' && activeRole === 'Citizen' && (
          <CitizenPortal
            incidents={incidents}
            hospitals={hospitals}
            alerts={alerts}
            onCreateIncident={handleCreateIncident}
          />
        )}
        {status === 'ready' && activeRole === 'Admin' && (
          <AdminDashboard
            incidents={incidents}
            teams={teams}
            hospitals={hospitals}
            alerts={alerts}
            onDispatch={handleDispatch}
            onVerify={handleVerify}
            onSendAlert={handleSendAlert}
          />
        )}
        {status === 'ready' && activeRole === 'Rescue' && (
          <RescueConsole
            incidents={incidents}
            teams={teams}
            hospitals={hospitals}
            activeTeamId={activeTeamId}
            setActiveTeamId={setActiveTeamId}
            onAdvanceStatus={handleAdvanceStatus}
            onUpdateCasualties={handleUpdateCasualties}
          />
        )}
        {status === 'ready' && activeRole === 'Hospital' && (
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
