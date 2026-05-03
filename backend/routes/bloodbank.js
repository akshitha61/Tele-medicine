// ============================================================
// routes/bloodbank.js - Blood Bank Management
// ============================================================

const express = require('express');
const router = express.Router();
const { BloodBank } = require('../models/index');
const { authenticate, authorize } = require('../middleware/auth');

// ─── GET all blood bank data ──────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const bloodBank = await BloodBank.find().sort({ bloodGroup: 1 });
    res.json({ success: true, bloodBank });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch blood bank data.' });
  }
});

// ─── GET specific blood group ─────────────────────────────────
router.get('/:bloodGroup', async (req, res) => {
  try {
    const bloodGroup = decodeURIComponent(req.params.bloodGroup);
    const data = await BloodBank.findOne({ bloodGroup });
    if (!data) return res.status(404).json({ success: false, message: 'Blood group not found.' });
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch blood group data.' });
  }
});

// ─── POST request blood (patient) ────────────────────────────
router.post('/request', authenticate, authorize('patient'), async (req, res) => {
  try {
    const { bloodGroup, unitsRequired, urgency, hospital, notes } = req.body;

    if (!bloodGroup || !unitsRequired) {
      return res.status(400).json({ success: false, message: 'Blood group and units required.' });
    }

    const bloodBank = await BloodBank.findOne({ bloodGroup });
    if (!bloodBank) {
      return res.status(404).json({ success: false, message: 'Blood group not found in system.' });
    }

    const request = {
      patient: req.user._id,
      patientName: req.user.name,
      unitsRequired,
      urgency: urgency || 'normal',
      hospital,
      notes,
      status: 'pending',
      requestedAt: new Date()
    };

    bloodBank.requests.push(request);
    await bloodBank.save();

    res.status(201).json({
      success: true,
      message: 'Blood request submitted successfully!',
      request: bloodBank.requests[bloodBank.requests.length - 1]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to submit blood request.' });
  }
});

// ─── GET all blood requests (admin) ──────────────────────────
router.get('/admin/requests', authenticate, authorize('admin'), async (req, res) => {
  try {
    const bloodBank = await BloodBank.find().populate('requests.patient', 'name email phone');
    
    // Flatten all requests with blood group info
    const allRequests = [];
    bloodBank.forEach(bb => {
      bb.requests.forEach(req => {
        allRequests.push({
          ...req.toObject(),
          bloodGroup: bb.bloodGroup,
          bloodBankId: bb._id
        });
      });
    });

    allRequests.sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));
    res.json({ success: true, count: allRequests.length, requests: allRequests });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch requests.' });
  }
});

// ─── PUT update blood stock (admin) ──────────────────────────
router.put('/:bloodGroup/stock', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { units, operation } = req.body; // operation: 'set' | 'add' | 'subtract'
    const bloodGroup = decodeURIComponent(req.params.bloodGroup);

    let bloodBank = await BloodBank.findOne({ bloodGroup });
    if (!bloodBank) {
      bloodBank = new BloodBank({ bloodGroup, availableUnits: 0 });
    }

    if (operation === 'add') bloodBank.availableUnits += units;
    else if (operation === 'subtract') bloodBank.availableUnits = Math.max(0, bloodBank.availableUnits - units);
    else bloodBank.availableUnits = units;

    bloodBank.lastUpdated = new Date();
    await bloodBank.save();

    res.json({ success: true, message: 'Blood stock updated.', bloodBank });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update blood stock.' });
  }
});

// ─── PATCH update request status (admin) ─────────────────────
router.patch('/:bloodGroup/requests/:requestId', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { status } = req.body;
    const bloodGroup = decodeURIComponent(req.params.bloodGroup);

    const bloodBank = await BloodBank.findOne({ bloodGroup });
    if (!bloodBank) return res.status(404).json({ success: false, message: 'Blood group not found.' });

    const request = bloodBank.requests.id(req.params.requestId);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });

    // Deduct stock if approved/fulfilled
    if (status === 'fulfilled' && request.status !== 'fulfilled') {
      if (bloodBank.availableUnits < request.unitsRequired) {
        return res.status(400).json({ success: false, message: 'Insufficient blood units.' });
      }
      bloodBank.availableUnits -= request.unitsRequired;
    }

    request.status = status;
    await bloodBank.save();

    res.json({ success: true, message: 'Request status updated.', bloodBank });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update request.' });
  }
});

module.exports = router;
