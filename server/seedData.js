import { Incident, Team, Hospital, Alert, Counter } from './models.js';

const pt = (lat, lng) => ({ type: 'Point', coordinates: [lng, lat] });

export async function seedDatabase() {
  await Promise.all([Incident.deleteMany({}), Team.deleteMany({}), Hospital.deleteMany({}), Alert.deleteMany({}), Counter.deleteMany({})]);

  await Team.insertMany([
    { teamId: 'RT-01', name: 'NDRF Alpha-1 (Dehradun)', location: pt(30.3165, 78.0322), status: 'Available', specialty: 'Flood & Swift Water' },
    { teamId: 'RT-02', name: 'SDRF Fire Unit-4', location: pt(30.345, 78.065), status: 'Deployed', specialty: 'Forest Fire & Rescue' },
    { teamId: 'RT-03', name: 'Civil Defence Squad-7', location: pt(30.289, 77.998), status: 'Available', specialty: 'Urban Triage & Search' },
  ]);

  await Hospital.insertMany([
    { hospitalId: 'H-01', name: 'Doon Medical College Hospital', location: pt(30.321, 78.041), beds: { general: 18, icu: 6, ventilators: 4, trauma: 3 } },
    { hospitalId: 'H-02', name: 'Max Super Speciality Dehradun', location: pt(30.362, 78.078), beds: { general: 12, icu: 5, ventilators: 3, trauma: 2 } },
    { hospitalId: 'H-03', name: 'AIIMS Rishikesh Trauma Wing', location: pt(30.076, 78.286), beds: { general: 24, icu: 10, ventilators: 7, trauma: 5 } },
  ]);

  await Incident.insertMany([
    {
      incidentId: 'INC-101',
      hazard: 'Flood',
      locationName: 'Rispana River Zone-B',
      location: pt(30.312, 78.048),
      severity: 'High',
      description: 'Rapid water rise near bridge approach; 4 vehicles stranded.',
      status: 'Reported',
      aiAnalysis: { label: 'flood_water_inundation', confidence: 0.91, source: 'simulated' },
    },
    {
      incidentId: 'INC-102',
      hazard: 'Forest Fire',
      locationName: 'Mussoorie Foothills Sector-3',
      location: pt(30.358, 78.071),
      severity: 'Critical',
      description: 'Dense smoke plume spotted near pine ridge.',
      status: 'Assigned',
      assignedTeamId: 'RT-02',
      assignedHospitalId: 'H-02',
      casualties: 1,
      aiAnalysis: { label: 'active_fire_smoke_plume', confidence: 0.88, source: 'simulated' },
    },
  ]);

  await Counter.create({ _id: 'incident', seq: 102 });
}
