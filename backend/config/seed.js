// ============================================================
// config/seed.js - Database Seeder with Sample Data
// ============================================================

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');
const Appointment = require('../models/Appointment');
const { Medicine, BloodBank, Prescription } = require('../models/index');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Appointment.deleteMany({}),
      Medicine.deleteMany({}),
      BloodBank.deleteMany({}),
      Prescription.deleteMany({})
    ]);
    console.log('🗑️  Cleared existing data');

    // ─── Create Admin ─────────────────────────────────────────
    const admin = await User.create({
      name: 'System Admin',
      email: 'admin@telemedicine.com',
      password: 'admin123',
      role: 'admin',
      phone: '+91-9999999999'
    });

    // ─── Create Doctors ───────────────────────────────────────
    const doctors = await User.create([
      {
        name: 'Dr. Sarah Johnson',
        email: 'sarah.johnson@telemedicine.com',
        password: 'doctor123',
        role: 'doctor',
        specialization: 'Cardiologist',
        experience: 12,
        licenseNumber: 'MCI-2012-001',
        consultationFee: 800,
        phone: '+91-9876543210',
        availability: [
          { day: 'Monday', startTime: '09:00', endTime: '17:00' },
          { day: 'Wednesday', startTime: '09:00', endTime: '17:00' },
          { day: 'Friday', startTime: '09:00', endTime: '14:00' }
        ]
      },
      {
        name: 'Dr. Rajesh Kumar',
        email: 'rajesh.kumar@telemedicine.com',
        password: 'doctor123',
        role: 'doctor',
        specialization: 'General Physician',
        experience: 8,
        licenseNumber: 'MCI-2016-002',
        consultationFee: 500,
        phone: '+91-9876543211',
        availability: [
          { day: 'Monday', startTime: '10:00', endTime: '18:00' },
          { day: 'Tuesday', startTime: '10:00', endTime: '18:00' },
          { day: 'Thursday', startTime: '10:00', endTime: '18:00' },
          { day: 'Saturday', startTime: '10:00', endTime: '14:00' }
        ]
      },
      {
        name: 'Dr. Priya Sharma',
        email: 'priya.sharma@telemedicine.com',
        password: 'doctor123',
        role: 'doctor',
        specialization: 'Dermatologist',
        experience: 6,
        licenseNumber: 'MCI-2018-003',
        consultationFee: 700,
        phone: '+91-9876543212'
      },
      {
        name: 'Dr. Michael Chen',
        email: 'michael.chen@telemedicine.com',
        password: 'doctor123',
        role: 'doctor',
        specialization: 'Orthopedic',
        experience: 15,
        licenseNumber: 'MCI-2009-004',
        consultationFee: 1000,
        phone: '+91-9876543213'
      },
      {
        name: 'Dr. Anita Patel',
        email: 'anita.patel@telemedicine.com',
        password: 'doctor123',
        role: 'doctor',
        specialization: 'Pediatrician',
        experience: 10,
        licenseNumber: 'MCI-2014-005',
        consultationFee: 600,
        phone: '+91-9876543214'
      }
    ]);

    // ─── Create Patients ──────────────────────────────────────
    const patients = await User.create([
      {
        name: 'John Smith',
        email: 'john.smith@example.com',
        password: 'patient123',
        role: 'patient',
        phone: '+91-9123456789',
        dateOfBirth: new Date('1990-05-15'),
        bloodGroup: 'O+',
        address: '123 Main Street, Hyderabad, Telangana 500001',
        medicalHistory: ['Hypertension', 'Type 2 Diabetes'],
        emergencyContact: '+91-9123456790'
      },
      {
        name: 'Priya Reddy',
        email: 'priya.reddy@example.com',
        password: 'patient123',
        role: 'patient',
        phone: '+91-9123456791',
        dateOfBirth: new Date('1995-08-20'),
        bloodGroup: 'B+',
        address: '456 Park Avenue, Hyderabad, Telangana 500032',
        medicalHistory: ['Asthma']
      },
      {
        name: 'Arjun Mehta',
        email: 'arjun.mehta@example.com',
        password: 'patient123',
        role: 'patient',
        phone: '+91-9123456792',
        dateOfBirth: new Date('1985-03-10'),
        bloodGroup: 'A-',
        address: '789 Lake View, Hyderabad, Telangana 500045'
      }
    ]);

    // ─── Create Medicines ─────────────────────────────────────
    await Medicine.create([
      { name: 'Paracetamol 500mg', genericName: 'Acetaminophen', category: 'tablet', manufacturer: 'Sun Pharma', price: 25, stock: 500, unit: 'strip', description: 'For fever and mild pain', requiresPrescription: false },
      { name: 'Amoxicillin 250mg', genericName: 'Amoxicillin', category: 'capsule', manufacturer: 'Cipla', price: 85, stock: 200, unit: 'strip', description: 'Antibiotic for bacterial infections', requiresPrescription: true },
      { name: 'Omeprazole 20mg', genericName: 'Omeprazole', category: 'capsule', manufacturer: 'Dr. Reddy\'s', price: 45, stock: 300, unit: 'strip', description: 'For acid reflux and GERD', requiresPrescription: false },
      { name: 'Metformin 500mg', genericName: 'Metformin HCl', category: 'tablet', manufacturer: 'USV', price: 60, stock: 400, unit: 'strip', description: 'For Type 2 Diabetes', requiresPrescription: true },
      { name: 'Atorvastatin 10mg', genericName: 'Atorvastatin', category: 'tablet', manufacturer: 'Pfizer', price: 120, stock: 250, unit: 'strip', description: 'For cholesterol management', requiresPrescription: true },
      { name: 'Azithromycin 500mg', genericName: 'Azithromycin', category: 'tablet', manufacturer: 'Cipla', price: 95, stock: 150, unit: 'strip', description: 'Antibiotic Z-pack', requiresPrescription: true },
      { name: 'Vitamin D3 60K', genericName: 'Cholecalciferol', category: 'capsule', manufacturer: 'Abbott', price: 150, stock: 300, unit: 'strip', description: 'Vitamin D supplement', requiresPrescription: false },
      { name: 'Cough Syrup 100ml', genericName: 'Dextromethorphan', category: 'syrup', manufacturer: 'Pfizer', price: 70, stock: 180, unit: 'bottle', description: 'Relief from dry cough', requiresPrescription: false },
      { name: 'Betamethasone Cream', genericName: 'Betamethasone', category: 'cream', manufacturer: 'GSK', price: 85, stock: 120, unit: 'tube', description: 'For skin inflammation', requiresPrescription: true },
      { name: 'Salbutamol Inhaler', genericName: 'Albuterol', category: 'inhaler', manufacturer: 'GSK', price: 350, stock: 80, unit: 'inhaler', description: 'For asthma relief', requiresPrescription: true },
      { name: 'Cetirizine 10mg', genericName: 'Cetirizine', category: 'tablet', manufacturer: 'UCB', price: 30, stock: 450, unit: 'strip', description: 'Antihistamine for allergies', requiresPrescription: false },
      { name: 'Ibuprofen 400mg', genericName: 'Ibuprofen', category: 'tablet', manufacturer: 'Mankind', price: 35, stock: 400, unit: 'strip', description: 'Anti-inflammatory pain reliever', requiresPrescription: false }
    ]);

    // ─── Create Blood Bank Data ───────────────────────────────
    await BloodBank.create([
      { bloodGroup: 'A+', availableUnits: 25 },
      { bloodGroup: 'A-', availableUnits: 8 },
      { bloodGroup: 'B+', availableUnits: 30 },
      { bloodGroup: 'B-', availableUnits: 5 },
      { bloodGroup: 'AB+', availableUnits: 12 },
      { bloodGroup: 'AB-', availableUnits: 3 },
      { bloodGroup: 'O+', availableUnits: 40 },
      { bloodGroup: 'O-', availableUnits: 10 }
    ]);

    console.log('✅ Seed data created successfully!\n');
    console.log('═══════════════════════════════════════');
    console.log('📋 TEST CREDENTIALS');
    console.log('═══════════════════════════════════════');
    console.log('Admin:   admin@telemedicine.com / admin123');
    console.log('Doctor:  sarah.johnson@telemedicine.com / doctor123');
    console.log('Doctor:  rajesh.kumar@telemedicine.com / doctor123');
    console.log('Patient: john.smith@example.com / patient123');
    console.log('Patient: priya.reddy@example.com / patient123');
    console.log('═══════════════════════════════════════\n');

    mongoose.disconnect();
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    mongoose.disconnect();
    process.exit(1);
  }
};

seed();
