// ============================================================
// routes/video.js - Video Consultation Room Management
// ============================================================

const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const { authenticate } = require('../middleware/auth');

// ─── GET video room token/info for appointment ────────────────
router.get('/room/:appointmentId', authenticate, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.appointmentId)
      .populate('patient', 'name')
      .populate('doctor', 'name specialization');

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }

    // Verify access
    const isParticipant = 
      appointment.patient._id.toString() === req.user._id.toString() ||
      appointment.doctor._id.toString() === req.user._id.toString();

    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    if (appointment.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Appointment is cancelled.' });
    }

    // Mark as ongoing when joined
    if (appointment.status === 'confirmed') {
      appointment.status = 'ongoing';
      await appointment.save();
    }

    res.json({
      success: true,
      room: {
        roomId: appointment.roomId,
        appointmentId: appointment._id,
        patientName: appointment.patient.name,
        doctorName: appointment.doctor.name,
        doctorSpecialization: appointment.doctor.specialization,
        date: appointment.date,
        timeSlot: appointment.timeSlot,
        userRole: req.user.role,
        userName: req.user.name
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to get room info.' });
  }
});

module.exports = router;
