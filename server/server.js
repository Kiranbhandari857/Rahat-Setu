import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import multer from 'multer';

import { connectDB } from './db.js';
import { Incident, Team, Hospital, Alert, Counter, HAZARDS } from './models.js';
import { haversineKm } from './geo.js';
import { toIncident, toTeam, toHospital, toAlert } from './serializers.js';
import { analyzeImage } from './ai.js';
import { seedDatabase } from './seedData.js';

const PORT = process.env.PORT || 5000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadDir));

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9.]/g, '_')}`),
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, file.mimetype.startsWith('image/')),
});

/* ---------- helpers ---------- */
const ah = (fn) => (req, res, next) => fn(req, res, next).catch(next);

// live event ticker (shown in Navbar)
const eventLog = [];
function logEvent(msg) {
  const time = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const line = `${time} ${msg}`;
  eventLog.unshift(line);
  eventLog.length = Math.min(eventLog.length, 8);
  io.emit('event:log', line);
}

async function nextIncidentId() {
  const c = await Counter.findOneAndUpdate({ _id: 'incident' }, { $inc: { seq: 1 } }, { new: true, upsert: true });
  return `INC-${c.seq}`;
}

const findIncident = (id) => Incident.findOne({ incidentId: id });

const withDistance = (docs, lat, lng) =>
  docs
    .map((d) => ({ doc: d, distance: haversineKm(lat, lng, d.location.coordinates[1], d.location.coordinates[0]) }))
    .sort((a, b) => a.distance - b.distance);

async function getState() {
  const [incidents, teams, hospitals, alerts] = await Promise.all([
    Incident.find().sort({ createdAt: -1 }),
    Team.find().sort({ teamId: 1 }),
    Hospital.find().sort({ hospitalId: 1 }),
    Alert.find().sort({ createdAt: -1 }).limit(10),
  ]);
  return {
    incidents: incidents.map(toIncident),
    teams: teams.map(toTeam),
    hospitals: hospitals.map((h) => toHospital(h)),
    alerts: alerts.map(toAlert),
  };
}

/* ---------- basic ---------- */
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.get('/api/state', ah(async (req, res) => res.json(await getState())));

app.post('/api/reset', ah(async (req, res) => {
  await seedDatabase();
  logEvent('[Admin] Demo data reset');
  io.emit('state:reset');
  res.json({ ok: true });
}));

/* ---------- citizen: create incident / SOS ---------- */
app.post('/api/incidents', upload.single('image'), ah(async (req, res) => {
  const { type, locationName, description, priority, userId } = req.body;
  const lat = Number(req.body.lat);
  const lng = Number(req.body.lng);
  if (!HAZARDS.includes(type)) return res.status(400).json({ error: 'Invalid hazard type' });
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return res.status(400).json({ error: 'Valid lat/lng required' });

  const isSOS = priority === 'SOS';
  const aiAnalysis = await analyzeImage({ type, file: req.file });

  const incident = await Incident.create({
    incidentId: await nextIncidentId(),
    userId: userId || 'USER-01',
    hazard: type,
    locationName: locationName || 'GPS Captured Zone',
    location: { type: 'Point', coordinates: [lng, lat] },
    description: description || `Citizen-reported ${type.toLowerCase()} hazard requiring assessment.`,
    imageUrl: req.file ? `/uploads/${req.file.filename}` : null,
    priority: isSOS ? 'SOS' : 'Normal',
    severity: isSOS || type === 'Earthquake' || type === 'Forest Fire' ? 'Critical' : 'High',
    aiAnalysis,
  });

  io.emit('incident:new', toIncident(incident));
  logEvent(`[Socket.IO] ${isSOS ? 'SOS ' : ''}${type} report ${incident.incidentId} broadcast to Control Room`);
  res.status(201).json(toIncident(incident));
}));

app.get('/api/incidents', ah(async (req, res) => {
  const list = await Incident.find().sort({ createdAt: -1 });
  res.json(list.map(toIncident));
}));

/* ---------- admin: verify, nearest teams, assign ---------- */
app.patch('/api/incidents/:id/verify', ah(async (req, res) => {
  const inc = await findIncident(req.params.id);
  if (!inc) return res.status(404).json({ error: 'Incident not found' });
  if (inc.status !== 'Reported') return res.status(400).json({ error: `Cannot verify an incident with status ${inc.status}` });
  inc.status = 'Verified';
  await inc.save();
  io.emit('incident:updated', toIncident(inc));
  logEvent(`[Control Room] ${inc.incidentId} verified`);
  res.json(toIncident(inc));
}));

app.get('/api/incidents/:id/nearest-teams', ah(async (req, res) => {
  const inc = await findIncident(req.params.id);
  if (!inc) return res.status(404).json({ error: 'Incident not found' });
  const [lng, lat] = inc.location.coordinates;
  const teams = withDistance(await Team.find(), lat, lng);
  res.json(teams.map(({ doc, distance }) => ({ ...toTeam(doc), distance: +distance.toFixed(2) })));
}));

app.post('/api/incidents/:id/assign', ah(async (req, res) => {
  const inc = await findIncident(req.params.id);
  if (!inc) return res.status(404).json({ error: 'Incident not found' });
  if (inc.status === 'Completed') return res.status(400).json({ error: 'Incident already completed' });

  const [lng, lat] = inc.location.coordinates;
  const teams = withDistance(await Team.find(), lat, lng);
  const hospitals = withDistance(await Hospital.find(), lat, lng);

  const { teamId, hospitalId } = req.body;
  const teamEntry = teamId ? teams.find((x) => x.doc.teamId === teamId) : teams.find((x) => x.doc.status === 'Available');
  if (!teamEntry) return res.status(409).json({ error: teamId ? 'Team not found' : 'No available rescue team' });
  if (teamEntry.doc.status !== 'Available' && teamEntry.doc.teamId !== inc.assignedTeamId) {
    return res.status(409).json({ error: `${teamEntry.doc.name} is already deployed` });
  }
  const hospEntry = hospitalId ? hospitals.find((x) => x.doc.hospitalId === hospitalId) : hospitals[0];
  if (!hospEntry) return res.status(404).json({ error: 'Hospital not found' });

  // free previously assigned team if re-assigning
  if (inc.assignedTeamId && inc.assignedTeamId !== teamEntry.doc.teamId) {
    const old = await Team.findOneAndUpdate({ teamId: inc.assignedTeamId }, { status: 'Available' }, { new: true });
    if (old) io.emit('team:updated', toTeam(old));
  }

  teamEntry.doc.status = 'Deployed';
  await teamEntry.doc.save();
  inc.status = 'Assigned';
  inc.assignedTeamId = teamEntry.doc.teamId;
  inc.assignedHospitalId = hospEntry.doc.hospitalId;
  await inc.save();

  io.emit('team:updated', toTeam(teamEntry.doc));
  io.emit('incident:updated', toIncident(inc));
  logEvent(`[Dispatch] ${inc.incidentId} → ${teamEntry.doc.name} & ${hospEntry.doc.name}`);
  res.json(toIncident(inc));
}));

/* ---------- rescue team ---------- */
app.get('/api/teams', ah(async (req, res) => res.json((await Team.find().sort({ teamId: 1 })).map(toTeam))));

app.get('/api/teams/:teamId/incidents', ah(async (req, res) => {
  const list = await Incident.find({ assignedTeamId: req.params.teamId }).sort({ createdAt: -1 });
  res.json(list.map(toIncident));
}));

const RESCUE_STATUSES = ['Accepted', 'En Route', 'On Site', 'Completed'];

app.patch('/api/incidents/:id/status', ah(async (req, res) => {
  const { status } = req.body;
  if (!RESCUE_STATUSES.includes(status)) return res.status(400).json({ error: `Status must be one of ${RESCUE_STATUSES.join(', ')}` });
  const inc = await findIncident(req.params.id);
  if (!inc) return res.status(404).json({ error: 'Incident not found' });
  if (!inc.assignedTeamId) return res.status(400).json({ error: 'Incident has no assigned team yet' });

  inc.status = status;
  await inc.save();

  if (status === 'Completed') {
    const team = await Team.findOneAndUpdate({ teamId: inc.assignedTeamId }, { status: 'Available' }, { new: true });
    if (team) io.emit('team:updated', toTeam(team));
  }
  io.emit('incident:updated', toIncident(inc));
  logEvent(`[Rescue] ${inc.incidentId} status → ${status}`);
  res.json(toIncident(inc));
}));

app.patch('/api/incidents/:id/casualties', ah(async (req, res) => {
  const delta = Number(req.body.delta);
  if (!Number.isFinite(delta)) return res.status(400).json({ error: 'delta required' });
  const inc = await findIncident(req.params.id);
  if (!inc) return res.status(404).json({ error: 'Incident not found' });
  inc.casualties = Math.max(inc.admitted, inc.casualties + delta);
  await inc.save();
  io.emit('incident:updated', toIncident(inc));
  logEvent(`[Triage] ${inc.incidentId} casualty count → ${inc.casualties}`);
  res.json(toIncident(inc));
}));

/* ---------- hospitals (MSCC) ---------- */
app.get('/api/hospitals', ah(async (req, res) => res.json((await Hospital.find().sort({ hospitalId: 1 })).map((h) => toHospital(h)))));

app.get('/api/hospitals/nearest', ah(async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return res.status(400).json({ error: 'lat & lng query params required' });
  const sorted = withDistance(await Hospital.find(), lat, lng);
  res.json(sorted.map(({ doc, distance }) => toHospital(doc, distance)));
}));

const BED_FIELDS = ['trauma', 'icu', 'ventilators', 'general'];

app.patch('/api/hospitals/:id/beds', ah(async (req, res) => {
  const { field } = req.body;
  const delta = Number(req.body.delta);
  if (!BED_FIELDS.includes(field) || !Number.isFinite(delta)) return res.status(400).json({ error: 'field and delta required' });
  const hosp = await Hospital.findOne({ hospitalId: req.params.id });
  if (!hosp) return res.status(404).json({ error: 'Hospital not found' });
  hosp.beds[field] = Math.max(0, hosp.beds[field] + delta);
  hosp.lastUpdated = new Date();
  await hosp.save();
  io.emit('hospital:updated', toHospital(hosp));
  logEvent(`[MSCC] ${hosp.name} ${field.toUpperCase()} beds → ${hosp.beds[field]}`);
  res.json(toHospital(hosp));
}));

app.post('/api/incidents/:id/admit', ah(async (req, res) => {
  const inc = await findIncident(req.params.id);
  if (!inc) return res.status(404).json({ error: 'Incident not found' });
  if (!inc.assignedHospitalId) return res.status(400).json({ error: 'No hospital linked to this incident' });
  const pending = inc.casualties - inc.admitted;
  if (pending <= 0) return res.status(400).json({ error: 'No pending casualties to admit' });

  const hosp = await Hospital.findOne({ hospitalId: inc.assignedHospitalId });
  if (!hosp) return res.status(404).json({ error: 'Hospital not found' });

  const toTrauma = inc.admitted === 0 ? 1 : 0; // first patient goes to a trauma bay, rest to general beds
  hosp.beds.trauma = Math.max(0, hosp.beds.trauma - toTrauma);
  hosp.beds.general = Math.max(0, hosp.beds.general - (pending - toTrauma));
  hosp.lastUpdated = new Date();
  inc.admitted += pending;
  await Promise.all([hosp.save(), inc.save()]);

  io.emit('hospital:updated', toHospital(hosp));
  io.emit('incident:updated', toIncident(inc));
  logEvent(`[Hospital] ${hosp.name} admitted ${pending} casualties from ${inc.incidentId}`);
  res.json({ incident: toIncident(inc), hospital: toHospital(hosp) });
}));

/* ---------- disaster alerts ---------- */
app.get('/api/alerts', ah(async (req, res) => res.json((await Alert.find().sort({ createdAt: -1 }).limit(10)).map(toAlert))));

app.post('/api/alerts', ah(async (req, res) => {
  const { message, severity } = req.body;
  if (!message || !message.trim()) return res.status(400).json({ error: 'Alert message required' });
  const alert = await Alert.create({ message: message.trim(), severity: ['Info', 'Warning', 'Critical'].includes(severity) ? severity : 'Warning' });
  io.emit('alert:new', toAlert(alert));
  logEvent(`[Alert] ${alert.severity}: ${alert.message}`);
  res.status(201).json(toAlert(alert));
}));

/* ---------- sockets + errors ---------- */
io.on('connection', (socket) => {
  socket.emit('event:history', eventLog);
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Server error' });
});

/* ---------- start ---------- */
try {
  await connectDB();
} catch (err) {
  console.error('\nCould not connect to MongoDB:', err.message);
  console.error('Start MongoDB locally or set MONGODB_URI in server/.env (Atlas works).\n');
  process.exit(1);
}
if ((await Team.countDocuments()) === 0) {
  await seedDatabase();
  console.log('Seeded demo data');
}
server.listen(PORT, '0.0.0.0', () => console.log(`Rahat Setu API + Socket.IO running on http://localhost:${PORT}`));
