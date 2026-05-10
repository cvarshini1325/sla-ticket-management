/**
 * Seed script — creates demo users and default SLA rules
 * Run: node src/scripts/seed.js
 */
require('dotenv').config();

// Force Google DNS to bypass network restrictions
const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const mongoose = require('mongoose');
const User = require('../models/User');
const SlaRule = require('../models/SlaRule');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 15000,
    family: 4,
  });
  console.log('Connected to MongoDB');

  // Seed SLA rules
  const slaRules = [
    { priority: 'LOW',      response_time_minutes: 480,  resolution_time_minutes: 2880 },
    { priority: 'MEDIUM',   response_time_minutes: 240,  resolution_time_minutes: 1440 },
    { priority: 'HIGH',     response_time_minutes: 60,   resolution_time_minutes: 480  },
    { priority: 'CRITICAL', response_time_minutes: 15,   resolution_time_minutes: 120  },
  ];

  for (const rule of slaRules) {
    await SlaRule.findOneAndUpdate(
      { priority: rule.priority },
      rule,
      { upsert: true, new: true }
    );
    console.log(`SLA rule seeded: ${rule.priority}`);
  }

  // Seed demo users
  const users = [
    { name: 'Admin User',      email: 'admin@demo.com', password: 'admin123', role: 'ADMIN'     },
    { name: 'Support Agent',   email: 'agent@demo.com', password: 'agent123', role: 'AGENT'     },
    { name: 'Demo Requester',  email: 'user@demo.com',  password: 'user1234', role: 'REQUESTER' },
  ];

  for (const u of users) {
    const exists = await User.findOne({ email: u.email });
    if (!exists) {
      await User.create(u);
      console.log(`User seeded: ${u.email} (${u.role})`);
    } else {
      console.log(`User already exists: ${u.email}`);
    }
  }

  console.log('\nDemo accounts:');
  console.log('  admin@demo.com  / admin123  (ADMIN)');
  console.log('  agent@demo.com  / agent123  (AGENT)');
  console.log('  user@demo.com   / user1234  (REQUESTER)');

  await mongoose.disconnect();
  console.log('\nSeed complete.');
};

seed().catch((err) => { console.error(err); process.exit(1); });
