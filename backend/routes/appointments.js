const express = require('express');
const Appointment = require('../models/Appointment');
const authMiddleware = require('../middleware/auth');
const router = express.Router();

// GET /api/appointments/slots?date=YYYY-MM-DD
// Public — returns booked time slots for a given date
router.get('/slots', async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({ message: 'Date is required' });
    }
    const appointments = await Appointment.find({ date }).select('time -_id');
    const bookedSlots = appointments.map(a => a.time);
    res.json({ bookedSlots });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/appointments/book  — Public (patient booking)
router.post('/book', async (req, res) => {
  try {
    const { patientName, patientEmail, patientPhone, date, time, reason } = req.body;
    if (!patientName || !patientEmail || !patientPhone || !date || !time) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Check if slot already taken
    const existing = await Appointment.findOne({ date, time });
    if (existing) {
      return res.status(409).json({ message: 'This time slot is already booked. Please choose another.' });
    }

    const appointment = await Appointment.create({
      patientName, patientEmail, patientPhone, date, time,
      reason: reason || 'General Consultation',
      bookedBy: 'patient'
    });

    res.status(201).json({ message: 'Appointment booked successfully', appointment });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'This time slot is already booked. Please choose another.' });
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ---- Doctor-only routes below ----

// GET /api/appointments  — Doctor: get all appointments
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { date, status } = req.query;
    const filter = {};
    if (date) {
      filter.date = date;
    }
    if (status) {
      filter.status = status;
    }
    const appointments = await Appointment.find(filter).sort({ date: 1, time: 1 });
    res.json({ appointments });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/appointments  — Doctor: add appointment
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { patientName, patientEmail, patientPhone, date, time, reason } = req.body;
    if (!patientName || !patientEmail || !patientPhone || !date || !time) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const existing = await Appointment.findOne({ date, time });
    if (existing) {
      return res.status(409).json({ message: 'This time slot is already booked.' });
    }

    const appointment = await Appointment.create({
      patientName, patientEmail, patientPhone, date, time,
      reason: reason || 'General Consultation',
      status: 'confirmed',
      bookedBy: 'doctor'
    });

    res.status(201).json({ message: 'Appointment added successfully', appointment });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'This time slot is already booked.' });
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PATCH /api/appointments/:id/status  — Doctor: update status
router.patch('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['pending', 'confirmed', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }
    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    res.json({ message: 'Status updated', appointment });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// DELETE /api/appointments/:id  — Doctor: delete appointment
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const appointment = await Appointment.findByIdAndDelete(req.params.id);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    res.json({ message: 'Appointment deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
