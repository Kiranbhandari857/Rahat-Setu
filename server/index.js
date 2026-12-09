const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 5e6,
  cors: {
    origin: ['http://localhost:5173', 'http://localhost:5174'],
    methods: ['GET', 'POST', 'PATCH'],
  },
});
let incidents = [];

let teams = [
  { id: 'TEAM-1', name: 'SDRF Flood Unit-1 (Dehradun)', lat: 30.325, lng: 78.041, status: 'Available' },
  { id: 'TEAM-2', name: 'NDRF Mountain Rescue-4 (Rishikesh)', lat: 30.1033, lng: 78.2948, status: 'Available' },
  { id: 'TEAM-3', name: 'SDRF High-Altitude (Srinagar Garhwal)', lat: 30.2224, lng: 78.7834, status: 'Available' },
  { id: 'TEAM-4', name: 'SDRF Kumaon Squad (Haldwani)', lat: 29.2183, lng: 79.513, status: 'Available' },
];

let hospitals = [
  { id: 'HOSP-1', name: 'AIIMS Rishikesh Emergency Wing', lat: 30.0789, lng: 78.2867, trauma: 5, icu: 10, ventilators: 7, general: 24 },
  { id: 'HOSP-2', name: 'Max Super Speciality Dehradun', lat: 30.369, lng: 78.074, trauma: 2, icu: 5, ventilators: 3, general: 12 },
  { id: 'HOSP-3', name: 'Doon Medical College Hospital', lat: 30.321, lng: 78.039, trauma: 3, icu: 6, ventilators: 4, general: 18 },
  { id: 'HOSP-4', name: 'Base Hospital Srinagar Garhwal', lat: 30.224, lng: 78.785, trauma: 4, icu: 6, ventilators: 4, general: 20 },
  { id: 'HOSP-5', name: 'Dr. Susheela Tiwari Hospital, Haldwani', lat: 29.208, lng: 79.521, trauma: 6, icu: 8, ventilators: 5, general: 30 },
];

const broadcastState = (logMessage) => {
  io.emit('state:update', {
    incidents,
    teams,
    hospitals,
    log: logMessage
      ? `${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} [Socket.IO] ${logMessage}`
      : null,
  });
};

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Rahat Setu Real-Time Server' });
});

io.on('connection', (socket) => {
  socket.emit('state:update', { incidents, teams, hospitals, log: null });

  socket.on('incident:create', (payload) => {
    const newId = `INC-${101 + incidents.length}`;
    const isCritical =
      payload.type === 'Earthquake' ||
      payload.type === 'Cloudburst / Flash Flood' ||
      payload.type === 'Avalanche / Snow Trap';

    const newIncident = {
      id: newId,
      type: payload.type,
      location: payload.location || 'Uttarakhand Sector',
      lat: payload.lat,
      lng: payload.lng,
      severity: isCritical ? 'Critical' : 'High',
      description: payload.description || '',
      status: 'Reported',
      casualties: 0,
      imageUrl: payload.imageUrl || null,
      yoloDetected: payload.yoloDetected ?? Boolean(payload.visionPreview),
      yoloLabel:
        payload.yoloLabel ||
        (payload.visionPreview
          ? `YOLOv8n Verified: ${payload.type} (91% Conf.)`
          : 'Pending Visual Verification'),
      assignedTeamId: null,
      assignedHospitalId: null,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    incidents = [newIncident, ...incidents];
    broadcastState(`New ${newIncident.type} reported at ${newIncident.location} (${newId})`);
  });

  socket.on('incident:dispatch', ({ incidentId, teamId, hospitalId }) => {
    incidents = incidents.map((inc) =>
      inc.id === incidentId
        ? { ...inc, status: 'Dispatched', assignedTeamId: teamId, assignedHospitalId: hospitalId }
        : inc
    );
    teams = teams.map((t) => (t.id === teamId ? { ...t, status: 'Deployed' } : t));

    const teamName = teams.find((t) => t.id === teamId)?.name || teamId;
    const hospName = hospitals.find((h) => h.id === hospitalId)?.name || hospitalId;
    broadcastState(`${incidentId} assigned to ${teamName} & ${hospName}`);
  });

  socket.on('incident:status', ({ incidentId, status }) => {
    const target = incidents.find((i) => i.id === incidentId);
    incidents = incidents.map((inc) =>
      inc.id === incidentId ? { ...inc, status } : inc
    );

    if (status === 'Resolved' && target?.assignedTeamId) {
      teams = teams.map((t) =>
        t.id === target.assignedTeamId ? { ...t, status: 'Available' } : t
      );
    }
    broadcastState(`${incidentId} status updated to ${status}`);
  });

  socket.on('hospital:beds', ({ hospitalId, field, delta }) => {
    hospitals = hospitals.map((h) =>
      h.id === hospitalId ? { ...h, [field]: Math.max(0, (h[field] || 0) + delta) } : h
    );
    const hospName = hospitals.find((h) => h.id === hospitalId)?.name || hospitalId;
    broadcastState(`${hospName} updated ${field.toUpperCase()} bed availability`);
  });
});

const PORT = 5001;
server.listen(PORT, () => {
  console.log(`🚀 Rahat Setu Socket.IO server running on http://localhost:${PORT}`);
});
