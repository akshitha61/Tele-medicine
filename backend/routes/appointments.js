// ============================================================
// routes/appointments.js - Appointment Management
// ============================================================

const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');

// ─── GET all doctors (for patient to book) ────────────────────
router.get('/doctors', authenticate, async (req, res) => {
  try {
    const { specialization } = req.query;
    const query = { role: 'doctor', isActive: true };
    if (specialization) query.specialization = new RegExp(specialization, 'i');
    
    const doctors = await User.find(query)
      .select('name email specialization experience consultationFee availability phone');
    res.json({ success: true, doctors });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch doctors.' });
  }
});

// ─── POST book appointment (patient) ─────────────────────────
router.post('/', authenticate, authorize('patient'), async (req, res) => {
  try {
    const { doctorId, date, timeSlot, type, symptoms } = req.body;

    // Validate doctor exists
    const doctor = await User.findOne({ _id: doctorId, role: 'doctor' });
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found.' });
    }

    // Check for conflicting appointment
    const conflict = await Appointment.findOne({
      doctor: doctorId,
      date: new Date(date),
      timeSlot,
      status: { $in: ['pending', 'confirmed'] }
    });
    if (conflict) {
      return res.status(409).json({ success: false, message: 'Time slot already booked.' });
    }

    const roomId = uuidv4(); // unique video room per appointment
    
    const appointment = await Appointment.create({
      patient: req.user._id,
      doctor: doctorId,
      date: new Date(date),
      timeSlot,
      type: type || 'video',
      symptoms,
      roomId,
      fee: doctor.consultationFee
    });

    await appointment.populate(['patient', 'doctor']);
    
    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully!',
      appointment
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to book appointment.' });
  }
});

// ─── GET my appointments (patient & doctor) ───────────────────
router.get('/my', authenticate, async (req, res) => {
  try {
    const query = req.user.role === 'patient'
      ? { patient: req.user._id }
      : { doctor: req.user._id };

    if (req.query.status) query.status = req.query.status;

    const appointments = await Appointment.find(query)
      .populate('patient', 'name email phone bloodGroup')
      .populate('doctor', 'name email specialization consultationFee')
      .sort({ date: -1 });

    res.json({ success: true, count: appointments.length, appointments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch appointments.' });
  }
});

// ─── GET all appointments (admin) ────────────────────────────
router.get('/', authenticate, authorize('admin'), async (req, res) => {
  try {
    const appointments = await Appointment.find()
      .populate('patient', 'name email')
      .populate('doctor', 'name email specialization')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: appointments.length, appointments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch appointments.' });
  }
});

// ─── GET single appointment ───────────────────────────────────
router.get('/:id', authenticate, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('patient', 'name email phone bloodGroup dateOfBirth medicalHistory')
      .populate('doctor', 'name email specialization consultationFee');
    
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }

    // Check access
    const isPatient = appointment.patient._id.toString() === req.user._id.toString();
    const isDoctor = appointment.doctor._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isPatient && !isDoctor && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.json({ success: true, appointment });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch appointment.' });
  }
});

// ─── PUT update appointment status ────────────────────────────
router.put('/:id/status', authenticate, async (req, res) => {
  try {
    const { status } = req.body;
    const appointment = await Appointment.findById(req.params.id);
    
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }

    // Permission checks
    const isDoctor = appointment.doctor.toString() === req.user._id.toString();
    const isPatient = appointment.patient.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isDoctor && !isPatient && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    // Patients can only cancel
    if (isPatient && !['cancelled'].includes(status)) {
      return res.status(403).json({ success: false, message: 'Patients can only cancel appointments.' });
    }

    appointment.status = status;
    await appointment.save();

    res.json({ success: true, message: 'Appointment updated.', appointment });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update appointment.' });
  }
});

// ─── POST add chat message to appointment ─────────────────────
router.post('/:id/chat', authenticate, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message?.trim()) {
      return res.status(400).json({ success: false, message: 'Message cannot be empty.' });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }

    appointment.chatMessages.push({
      sender: req.user._id,
      senderName: req.user.name,
      message: message.trim(),
      timestamp: new Date()
    });

    await appointment.save();
    res.json({ success: true, message: 'Message sent.', chatMessages: appointment.chatMessages });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to send message.' });
  }
});

module.exports = router;
