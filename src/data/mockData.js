import { Waves, Flame, Activity, Mountain } from 'lucide-react';

export const HAZARD_META = {
  Flood: {
    icon: Waves,
    color: 'text-blue-600 bg-blue-50 border-blue-200',
    yoloSupported: true,
    yoloClass: 'flood_water_inundation',
    confidence: 0.91,
    forecastNote: 'LSTM + XGBoost Short-Term Flood Risk Active',
  },
  'Forest Fire': {
    icon: Flame,
    color: 'text-orange-600 bg-orange-50 border-orange-200',
    yoloSupported: true,
    yoloClass: 'active_fire_smoke_plume',
    confidence: 0.88,
    forecastNote: 'Coordination Workflow (No Fire-Spread Forecast Claimed)',
  },
  Earthquake: {
    icon: Activity,
    color: 'text-purple-600 bg-purple-50 border-purple-200',
    yoloSupported: false,
    yoloClass: 'xBD_post_disaster_review_context',
    confidence: null,
    forecastNote: 'Coordination & Damage Prioritization Context (No EQ Prediction)',
  },
  Landslide: {
    icon: Mountain,
    color: 'text-amber-700 bg-amber-50 border-amber-200',
    yoloSupported: false,
    yoloClass: 'terrain_susceptibility_review_context',
    confidence: null,
    forecastNote: 'Susceptibility Literature Context (No Live Landslide Forecast)',
  },
};

export const INITIAL_TEAMS = [
  { id: 'RT-01', name: 'NDRF Alpha-1 (Dehradun)', lat: 30.3165, lng: 78.0322, status: 'Available', specialty: 'Flood & Swift Water' },
  { id: 'RT-02', name: 'SDRF Fire Unit-4', lat: 30.3450, lng: 78.0650, status: 'Deployed', specialty: 'Forest Fire & Rescue' },
  { id: 'RT-03', name: 'Civil Defence Squad-7', lat: 30.2890, lng: 77.9980, status: 'Available', specialty: 'Urban Triage & Search' },
];

export const INITIAL_HOSPITALS = [
  { id: 'H-01', name: 'Doon Medical College Hospital', lat: 30.3210, lng: 78.0410, general: 18, icu: 6, ventilators: 4, trauma: 3 },
  { id: 'H-02', name: 'Max Super Speciality Dehradun', lat: 30.3620, lng: 78.0780, general: 12, icu: 5, ventilators: 3, trauma: 2 },
  { id: 'H-03', name: 'AIIMS Rishikesh Trauma Wing', lat: 30.0760, lng: 78.2860, general: 24, icu: 10, ventilators: 7, trauma: 5 },
];

export const INITIAL_INCIDENTS = [
  {
    id: 'INC-101',
    type: 'Flood',
    location: 'Rispana River Zone-B',
    lat: 30.3120,
    lng: 78.0480,
    severity: 'High',
    description: 'Rapid water rise near bridge approach; 4 vehicles stranded.',
    status: 'Reported',
    assignedTeamId: null,
    assignedHospitalId: null,
    casualties: 0,
    yoloDetected: true,
    yoloLabel: 'flood_water_inundation (91%)',
    timestamp: '10:14 AM',
  },
  {
    id: 'INC-102',
    type: 'Forest Fire',
    location: 'Mussoorie Foothills Sector-3',
    lat: 30.3580,
    lng: 78.0710,
    severity: 'Critical',
    description: 'Dense smoke plume spotted near pine ridge.',
    status: 'Assigned',
    assignedTeamId: 'RT-02',
    assignedHospitalId: 'H-02',
    casualties: 1,
    yoloDetected: true,
    yoloLabel: 'active_fire_smoke_plume (88%)',
    timestamp: '10:22 AM',
  },
];

export const FLOOD_FORECAST_DATA = [
  { hour: 'T+1h', lstm: 62, xgboost: 58, rainfall: 18 },
  { hour: 'T+2h', lstm: 71, xgboost: 66, rainfall: 24 },
  { hour: 'T+3h', lstm: 84, xgboost: 79, rainfall: 32 },
  { hour: 'T+4h', lstm: 89, xgboost: 85, rainfall: 29 },
  { hour: 'T+5h', lstm: 78, xgboost: 74, rainfall: 19 },
  { hour: 'T+6h', lstm: 68, xgboost: 64, rainfall: 12 },
];