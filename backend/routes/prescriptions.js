// ============================================================
// routes/prescriptions.js - E-Prescription Management
// ============================================================

const express = require('express');
const router = express.Router();
const { Prescription } = require('../models/index');
const { authenticate, authorize } = require('../middleware/auth');

// ─── POST create prescription (doctor only) ───────────────────
router.post('/', authenticate, authorize('doctor'), async (req, res) => {
  try {
    const { appointmentId, patientId, diagnosis, medicines, advice, followUpDate } = req.body;

    if (!patientId || !diagnosis || !medicines?.length) {
      return res.status(400).json({
        success: false,
        message: 'Patient, diagnosis, and at least one medicine are required.'
      });
    }

    const prescription = await Prescription.create({
      appointment: appointmentId,
      patient: patientId,
      doctor: req.user._id,
      diagnosis,
      medicines,
      advice,
      followUpDate
    });

    await prescription.populate([
      { path: 'patient', select: 'name email phone' },
      { path: 'doctor', select: 'name specialization licenseNumber' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Prescription created successfully!',
      prescription
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to create prescription.' });
  }
});

// ─── GET my prescriptions (patient) ──────────────────────────
router.get('/my', authenticate, async (req, res) => {
  try {
    const query = req.user.role === 'patient'
      ? { patient: req.user._id }
      : { doctor: req.user._id };

    const prescriptions = await Prescription.find(query)
      .populate('patient', 'name email dateOfBirth bloodGroup')
      .populate('doctor', 'name specialization licenseNumber')
      .populate('appointment', 'date timeSlot')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: prescriptions.length, prescriptions });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch prescriptions.' });
  }
});

// ─── GET all prescriptions (admin) ───────────────────────────
router.get('/', authenticate, authorize('admin'), async (req, res) => {
  try {
    const prescriptions = await Prescription.find()
      .populate('patient', 'name email')
      .populate('doctor', 'name specialization')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: prescriptions.length, prescriptions });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch prescriptions.' });
  }
});

// ─── GET single prescription ──────────────────────────────────
router.get('/:id', authenticate, async (req, res) => {
  try {
    const prescription = await Prescription.findById(req.params.id)
      .populate('patient', 'name email dateOfBirth bloodGroup')
      .populate('doctor', 'name specialization licenseNumber consultationFee')
      .populate('appointment', 'date timeSlot');

    if (!prescription) {
      return res.status(404).json({ success: false, message: 'Prescription not found.' });
    }

    // Access control
    const isPatient = prescription.patient._id.toString() === req.user._id.toString();
    const isDoctor = prescription.doctor._id.toString() === req.user._id.toString();
    if (!isPatient && !isDoctor && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.json({ success: true, prescription });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch prescription.' });
  }
});

// ─── GET patient prescriptions (doctor viewing patient history) ─
router.get('/patient/:patientId', authenticate, authorize('doctor', 'admin'), async (req, res) => {
  try {
    const prescriptions = await Prescription.find({ patient: req.params.patientId })
      .populate('doctor', 'name specialization')
      .populate('appointment', 'date timeSlot')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: prescriptions.length, prescriptions });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch patient prescriptions.' });
  }
});

module.exports = router;
