// Converts DB documents into the flat shape the React components already use.
const fmtTime = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

const aiLabel = (a) => {
  if (!a || !a.label) return 'No AI analysis';
  return a.confidence != null ? `${a.label} (${Math.round(a.confidence * 100)}%) • ${a.source}` : a.label;
};

export const toIncident = (i) => ({
  id: i.incidentId,
  userId: i.userId,
  type: i.hazard,
  location: i.locationName,
  lat: i.location.coordinates[1],
  lng: i.location.coordinates[0],
  description: i.description,
  severity: i.severity,
  priority: i.priority,
  status: i.status,
  assignedTeamId: i.assignedTeamId,
  assignedHospitalId: i.assignedHospitalId,
  casualties: i.casualties,
  admitted: i.admitted,
  imageUrl: i.imageUrl,
  aiAnalysis: i.aiAnalysis,
  yoloDetected: !!(i.aiAnalysis && i.aiAnalysis.confidence != null),
  yoloLabel: aiLabel(i.aiAnalysis),
  timestamp: fmtTime(i.createdAt),
  createdAt: i.createdAt,
});

export const toTeam = (t) => ({
  id: t.teamId,
  name: t.name,
  specialty: t.specialty,
  status: t.status,
  lat: t.location.coordinates[1],
  lng: t.location.coordinates[0],
});

export const toHospital = (h, distance) => ({
  id: h.hospitalId,
  name: h.name,
  lat: h.location.coordinates[1],
  lng: h.location.coordinates[0],
  trauma: h.beds.trauma,
  icu: h.beds.icu,
  ventilators: h.beds.ventilators,
  general: h.beds.general,
  lastUpdated: fmtTime(h.lastUpdated),
  ...(distance !== undefined && { distance: +distance.toFixed(2) }),
});

export const toAlert = (a) => ({
  id: String(a._id),
  message: a.message,
  severity: a.severity,
  time: fmtTime(a.createdAt),
});
