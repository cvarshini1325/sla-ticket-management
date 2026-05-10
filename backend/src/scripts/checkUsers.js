require('dotenv').config();
const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const mongoose = require('mongoose');
const User = require('../models/User');

const check = async () => {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 15000, family: 4 });
  const users = await User.find({}).select('name email role');
  console.log('Users in database:');
  console.log(users);
  await mongoose.disconnect();
};

check().catch(console.error);
