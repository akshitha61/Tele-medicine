// ============================================================
// src/pages/LoginPage.js
// ============================================================

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await authAPI.login(form);
      login(data.user, data.token);
      toast.success(`Welcome back, ${data.user.name}!`);
      navigate(`/${data.user.role}/dashboard`);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role) => {
    const creds = {
      admin: { email: 'admin@telemedicine.com', password: 'admin123' },
      doctor: { email: 'sarah.johnson@telemedicine.com', password: 'doctor123' },
      patient: { email: 'john.smith@example.com', password: 'patient123' }
    };
    setForm(creds[role]);
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0a84ff 100%)'
    }}>
      {/* Left Panel */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', padding: '60px 40px',
        color: 'white'
      }}>
        <div style={{ maxWidth: 480 }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>🏥</div>
          <h1 style={{ fontSize: 42, fontWeight: 800, lineHeight: 1.2, marginBottom: 16 }}>
            MediConnect<br />
            <span style={{ color: '#00c9b1' }}>Telemedicine</span>
          </h1>
          <p style={{ fontSize: 17, opacity: 0.8, lineHeight: 1.7, marginBottom: 40 }}>
            Advanced healthcare at your fingertips. Connect with doctors, manage prescriptions,
            order medicines, and check blood availability — all in one platform.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { icon: '📹', text: 'Real-time Video Consultations' },
              { icon: '💊', text: 'Online Pharmacy with Home Delivery' },
              { icon: '🩸', text: 'Blood Bank Management System' },
              { icon: '📋', text: 'Digital E-Prescriptions' }
            ].map(f => (
              <div key={f.text} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 22 }}>{f.icon}</span>
                <span style={{ fontSize: 15, opacity: 0.9 }}>{f.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div style={{
        width: 460, background: 'white', display: 'flex',
        flexDirection: 'column', justifyContent: 'center', padding: '60px 48px',
        boxShadow: '-20px 0 60px rgba(0,0,0,0.2)'
      }}>
        <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Welcome Back</h2>
        <p style={{ color: 'var(--text-3)', fontSize: 14, marginBottom: 32 }}>
          Sign in to your account to continue
        </p>

        {/* Quick Login Buttons */}
        <div style={{ marginBottom: 24 }}>
          <p style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 600, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Quick Demo Login
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            {['admin', 'doctor', 'patient'].map(role => (
              <button key={role} onClick={() => fillDemo(role)} className="btn btn-ghost btn-sm" style={{ flex: 1, textTransform: 'capitalize', fontSize: 12 }}>
                {role === 'admin' ? '👑' : role === 'doctor' ? '👨‍⚕️' : '🧑'} {role}
              </button>
            ))}
          </div>
        </div>

        <div style={{ height: 1, background: 'var(--border)', marginBottom: 24, position: 'relative' }}>
          <span style={{
            position: 'absolute', top: '50%', left: '50%',
            transform: 'translate(-50%, -50%)',
            background: 'white', padding: '0 12px',
            color: 'var(--text-3)', fontSize: 12
          }}>or sign in manually</span>
        </div>

        {error && <div className="alert alert-error">⚠️ {error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email" name="email" className="form-input"
              placeholder="Enter your email"
              value={form.email} onChange={handleChange} required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password" name="password" className="form-input"
              placeholder="Enter your password"
              value={form.password} onChange={handleChange} required
            />
          </div>
          <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading}>
            {loading ? '⏳ Signing in...' : '🔐 Sign In'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 24, fontSize: 14, color: 'var(--text-3)' }}>
          Don't have an account?{' '}
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}
