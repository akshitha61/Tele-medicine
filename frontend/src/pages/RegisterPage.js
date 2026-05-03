// ============================================================
// src/pages/RegisterPage.js
// ============================================================

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const SPECIALIZATIONS = ['General Physician', 'Cardiologist', 'Dermatologist', 'Orthopedic', 
  'Pediatrician', 'Neurologist', 'Gynecologist', 'Psychiatrist', 'ENT Specialist', 
  'Ophthalmologist', 'Urologist', 'Oncologist', 'Endocrinologist'];

export default function RegisterPage() {
  const [role, setRole] = useState('patient');
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '', phone: '',
    specialization: '', experience: '', licenseNumber: '', consultationFee: '',
    dateOfBirth: '', bloodGroup: '', address: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await authAPI.register({ ...form, role });
      login(data.user, data.token);
      toast.success('Registration successful! Welcome to MediConnect!');
      navigate(`/${data.user.role}/dashboard`);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 16px' }}>
      <div style={{ width: '100%', maxWidth: 640 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 48 }}>🏥</div>
          <h1 style={{ fontSize: 28, fontWeight: 800, marginTop: 8 }}>Create Account</h1>
          <p style={{ color: 'var(--text-3)', marginTop: 4 }}>Join MediConnect today</p>
        </div>

        <div className="card">
          {/* Role Selector */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
            {['patient', 'doctor'].map(r => (
              <button key={r} type="button"
                onClick={() => setRole(r)}
                style={{
                  flex: 1, padding: '12px', borderRadius: 10, border: '2px solid',
                  borderColor: role === r ? 'var(--primary)' : 'var(--border)',
                  background: role === r ? 'var(--primary-light)' : 'var(--surface)',
                  cursor: 'pointer', fontFamily: 'Outfit, sans-serif',
                  fontWeight: 600, fontSize: 14,
                  color: role === r ? 'var(--primary)' : 'var(--text-2)',
                  transition: 'all 0.2s'
                }}>
                {r === 'patient' ? '🧑 Register as Patient' : '👨‍⚕️ Register as Doctor'}
              </button>
            ))}
          </div>

          {error && <div className="alert alert-error">⚠️ {error}</div>}

          <form onSubmit={handleSubmit}>
            {/* Common Fields */}
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input type="text" name="name" className="form-input" placeholder="John Smith" value={form.name} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input type="tel" name="phone" className="form-input" placeholder="+91-9876543210" value={form.phone} onChange={handleChange} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input type="email" name="email" className="form-input" placeholder="your@email.com" value={form.email} onChange={handleChange} required />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Password *</label>
                <input type="password" name="password" className="form-input" placeholder="Min. 6 characters" value={form.password} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm Password *</label>
                <input type="password" name="confirmPassword" className="form-input" placeholder="Repeat password" value={form.confirmPassword} onChange={handleChange} required />
              </div>
            </div>

            {/* Doctor-specific Fields */}
            {role === 'doctor' && (
              <>
                <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '8px 0 20px' }} />
                <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-3)', marginBottom: 16 }}>PROFESSIONAL INFORMATION</p>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Specialization *</label>
                    <select name="specialization" className="form-select" value={form.specialization} onChange={handleChange} required>
                      <option value="">Select specialization</option>
                      {SPECIALIZATIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Experience (years)</label>
                    <input type="number" name="experience" className="form-input" placeholder="5" min="0" value={form.experience} onChange={handleChange} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">License Number *</label>
                    <input type="text" name="licenseNumber" className="form-input" placeholder="MCI-2020-001" value={form.licenseNumber} onChange={handleChange} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Consultation Fee (₹)</label>
                    <input type="number" name="consultationFee" className="form-input" placeholder="500" min="0" value={form.consultationFee} onChange={handleChange} />
                  </div>
                </div>
              </>
            )}

            {/* Patient-specific Fields */}
            {role === 'patient' && (
              <>
                <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '8px 0 20px' }} />
                <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-3)', marginBottom: 16 }}>PERSONAL INFORMATION</p>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input type="date" name="dateOfBirth" className="form-input" value={form.dateOfBirth} onChange={handleChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Blood Group</label>
                    <select name="bloodGroup" className="form-select" value={form.bloodGroup} onChange={handleChange}>
                      <option value="">Select blood group</option>
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea name="address" className="form-textarea" placeholder="Your full address" value={form.address} onChange={handleChange} style={{ minHeight: 80 }} />
                </div>
              </>
            )}

            <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading} style={{ marginTop: 8 }}>
              {loading ? '⏳ Creating account...' : '🚀 Create Account'}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'var(--text-3)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
