// ============================================================
// models/Prescription.js
// ============================================================
const mongoose = require('mongoose');

const prescriptionSchema = new mongoose.Schema({
  appointment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment'
  },
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  diagnosis: {
    type: String,
    required: true,
    trim: true
  },
  medicines: [{
    name: { type: String, required: true },
    dosage: String,
    frequency: String,  // e.g., "3 times a day"
    duration: String,   // e.g., "7 days"
    instructions: String
  }],
  advice: String,
  followUpDate: Date,
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// ============================================================
// models/Medicine.js
// ============================================================
const medicineSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Medicine name is required'],
    trim: true
  },
  genericName: { type: String, trim: true },
  category: {
    type: String,
    enum: ['tablet', 'capsule', 'syrup', 'injection', 'cream', 'drops', 'inhaler', 'other'],
    required: true
  },
  manufacturer: String,
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: 0
  },
  stock: {
    type: Number,
    required: true,
    default: 0,
    min: 0
  },
  unit: { type: String, default: 'strip' },
  description: String,
  requiresPrescription: { type: Boolean, default: false },
  expiryDate: Date,
  imageUrl: String,
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// ============================================================
// models/Order.js
// ============================================================
const orderSchema = new mongoose.Schema({
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  prescription: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Prescription'
  },
  items: [{
    medicine: { type: mongoose.Schema.Types.ObjectId, ref: 'Medicine', required: true },
    medicineName: String,
    quantity: { type: Number, required: true, min: 1 },
    price: Number,
    subtotal: Number
  }],
  totalAmount: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
    default: 'pending'
  },
  deliveryAddress: {
    type: String,
    required: true
  },
  paymentMethod: {
    type: String,
    enum: ['cash_on_delivery', 'online'],
    default: 'cash_on_delivery'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid'],
    default: 'pending'
  },
  notes: String
}, { timestamps: true });

// ============================================================
// models/BloodBank.js
// ============================================================
const bloodBankSchema = new mongoose.Schema({
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    required: true,
    unique: true
  },
  availableUnits: {
    type: Number,
    default: 0,
    min: 0
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  requests: [{
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    patientName: String,
    unitsRequired: Number,
    urgency: { type: String, enum: ['normal', 'urgent', 'critical'], default: 'normal' },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'fulfilled'], default: 'pending' },
    hospital: String,
    requestedAt: { type: Date, default: Date.now },
    notes: String
  }]
}, { timestamps: true });

module.exports = {
  Prescription: mongoose.model('Prescription', prescriptionSchema),
  Medicine: mongoose.model('Medicine', medicineSchema),
  Order: mongoose.model('Order', orderSchema),
  BloodBank: mongoose.model('BloodBank', bloodBankSchema)
};
