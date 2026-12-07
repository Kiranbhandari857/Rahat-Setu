import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './db.js';
import { seedDatabase } from './seedData.js';

await connectDB();
await seedDatabase();
console.log('Database reset with demo data (3 teams, 3 hospitals, 2 incidents)');
await mongoose.disconnect();
