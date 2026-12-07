import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const HAZARDS = ['Flood', 'Forest Fire', 'Earthquake', 'Landslide'];
export const STATUSES = ['Reported', 'Verified', 'Assigned', 'Accepted', 'En Route', 'On Site', 'Completed'];

// GeoJSON point: coordinates are [longitude, latitude]
const pointSchema = new Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true },
  },
  { _id: false }
);

const incidentSchema = new Schema(
  {
    incidentId: { type: String, unique: true, required: true },
    userId: { type: String, default: 'USER-01' },
    hazard: { type: String, enum: HAZARDS, required: true },
    locationName: String,
    location: { type: pointSchema, required: true },
    description: String,
    imageUrl: { type: String, default: null },
    priority: { type: String, enum: ['Normal', 'SOS'], default: 'Normal' },
    severity: { type: String, default: 'High' },
    status: { type: String, enum: STATUSES, default: 'Reported' },
    assignedTeamId: { type: String, default: null },
    assignedHospitalId: { type: String, default: null },
    casualties: { type: Number, default: 0 },
    admitted: { type: Number, default: 0 },
    aiAnalysis: { label: String, confidence: Number, source: String },
  },
  { timestamps: true }
);
incidentSchema.index({ location: '2dsphere' });

const teamSchema = new Schema({
  teamId: { type: String, unique: true, required: true },
  name: String,
  specialty: String,
  location: { type: pointSchema, required: true },
  status: { type: String, enum: ['Available', 'Deployed'], default: 'Available' },
});
teamSchema.index({ location: '2dsphere' });

const hospitalSchema = new Schema({
  hospitalId: { type: String, unique: true, required: true },
  name: String,
  location: { type: pointSchema, required: true },
  beds: {
    trauma: { type: Number, default: 0 },
    icu: { type: Number, default: 0 },
    ventilators: { type: Number, default: 0 },
    general: { type: Number, default: 0 },
  },
  lastUpdated: { type: Date, default: Date.now },
});
hospitalSchema.index({ location: '2dsphere' });

const alertSchema = new Schema(
  {
    message: { type: String, required: true },
    severity: { type: String, enum: ['Info', 'Warning', 'Critical'], default: 'Warning' },
  },
  { timestamps: true }
);

const counterSchema = new Schema({ _id: String, seq: { type: Number, default: 0 } });

export const Incident = model('Incident', incidentSchema);
export const Team = model('Team', teamSchema);
export const Hospital = model('Hospital', hospitalSchema);
export const Alert = model('Alert', alertSchema);
export const Counter = model('Counter', counterSchema);
