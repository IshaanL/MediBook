require('dotenv').config();
const mongoose = require('mongoose');
const Doctor = require('./models/Doctor');

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  await Doctor.deleteMany({});

  const doctor = await Doctor.create({
    name: 'Dr. Arjun Sharma',
    email: 'doctor@medibook.com',
    password: 'Doctor@123',
    specialization: 'General Physician'
  });

  console.log('\n Doctor account created!');
  console.log('   Email   :', doctor.email);
  console.log('   Password: Doctor@123\n');

  await mongoose.disconnect();
}

seed().catch(console.error);
