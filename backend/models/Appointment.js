const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  patientName: { type: String, required: true, trim: true },
  patientEmail: { type: String, required: true, trim: true, lowercase: true },
  patientPhone: { type: String, required: true, trim: true },
  date: { type: String, required: true },   // "YYYY-MM-DD"
  time: { type: String, required: true },   // "HH:MM"
  reason: { type: String, default: 'General Consultation', trim: true },
  status: { type: String, enum: ['pending', 'confirmed', 'cancelled'], default: 'pending' },
  bookedBy: { type: String, enum: ['patient', 'doctor'], default: 'patient' }
}, { timestamps: true });

// Compound unique index to prevent double-booking
appointmentSchema.index({ date: 1, time: 1 }, { unique: true });

module.exports = mongoose.model('Appointment', appointmentSchema);
