// ============================================================
// src/pages/ProfilePage.js - User Profile & Settings
// ============================================================

import React, { useState } from 'react';
import DashboardLayout from '../components/shared/DashboardLayout';
import { useAuth }     from '../context/AuthContext';
import { authAPI }     from '../utils/api';
import toast           from 'react-hot-toast';

const SPECIALIZATIONS = [
  'General Physician','Cardiologist','Dermatologist','Orthopedic',
  'Pediatrician','Neurologist','Gynecologist','Psychiatrist',
  'ENT Specialist','Ophthalmologist','Urologist','Oncologist','Endocrinologist'
];

const BLOOD_GROUPS = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

// ── Section Card ────────────────────────────────────────────
function Section({ title, icon, children }) {
  return (
    <div className="card" style={{ marginBottom: 20 }}>
      <div className="card-header">
        <h3 className="card-title">{icon} {title}</h3>
      </div>
      {children}
    </div>
  );
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [saving,  setSaving]  = useState(false);
  const [pwSaving,setPwSaving]= useState(false);
  const [activeTab, setTab]   = useState('profile');

  // Profile form
  const [profile, setProfile] = useState({
    name:             user.name            || '',
    phone:            user.phone           || '',
    address:          user.address         || '',
    bloodGroup:       user.bloodGroup      || '',
    specialization:   user.specialization  || '',
    experience:       user.experience      || '',
    consultationFee:  user.consultationFee || '',
    licenseNumber:    user.licenseNumber   || ''
  });

  // Availability (doctor only)
  const [availability, setAvailability] = useState(
    user.availability || []
  );

  // Password form
  const [passwords, setPasswords] = useState({
    currentPassword: '', newPassword: '', confirmPassword: ''
  });

  // Medical history (patient only)
  const [historyInput, setHistoryInput]   = useState('');
  const [medicalHistory, setMedicalHistory] = useState(user.medicalHistory || []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...profile };
      if (user.role === 'doctor') payload.availability = availability;
      if (user.role === 'patient') payload.medicalHistory = medicalHistory;

      const { data } = await authAPI.updateProfile(payload);
      updateUser(data.user);
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (passwords.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setPwSaving(true);
    try {
      await authAPI.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword:     passwords.newPassword
      });
      toast.success('Password changed successfully!');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setPwSaving(false);
    }
  };

  // ── Availability helpers ──────────────────────────────────
  const toggleDay = (day) => {
    const exists = availability.find(a => a.day === day);
    if (exists) {
      setAvailability(availability.filter(a => a.day !== day));
    } else {
      setAvailability([...availability, { day, startTime: '09:00', endTime: '17:00' }]);
    }
  };

  const updateDayTime = (day, field, value) => {
    setAvailability(availability.map(a => a.day === day ? { ...a, [field]: value } : a));
  };

  const addHistory = () => {
    if (!historyInput.trim()) return;
    setMedicalHistory([...medicalHistory, historyInput.trim()]);
    setHistoryInput('');
  };

  const removeHistory = (i) => {
    setMedicalHistory(medicalHistory.filter((_, idx) => idx !== i));
  };

  const tabs = ['profile', 'security', ...(user.role === 'doctor' ? ['availability'] : []), ...(user.role === 'patient' ? ['medical'] : [])];

  const roleColor = user.role === 'doctor' ? '#00c9b1' : user.role === 'admin' ? '#8b5cf6' : '#0a84ff';

  return (
    <DashboardLayout title="My Profile 👤" subtitle="Manage your account information and settings">

      {/* Avatar Banner */}
      <div className="card" style={{ marginBottom: 20, background: `linear-gradient(135deg, #0f172a, ${roleColor}22)`, borderColor: `${roleColor}33` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: `linear-gradient(135deg, ${roleColor}, ${roleColor}99)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'white', fontSize: 32, fontWeight: 800, flexShrink: 0,
            border: `3px solid ${roleColor}55`
          }}>
            {user.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>{user.name}</h2>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ background: `${roleColor}22`, color: roleColor, padding: '3px 12px', borderRadius: 20, fontSize: 13, fontWeight: 600, textTransform: 'capitalize' }}>
                {user.role}
              </span>
              {user.specialization && (
                <span style={{ color: 'var(--text-3)', fontSize: 14 }}>
                  🩺 {user.specialization}
                </span>
              )}
              {user.email && (
                <span style={{ color: 'var(--text-3)', fontSize: 14 }}>✉️ {user.email}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: 4, background: 'var(--surface)', padding: 4, borderRadius: 12, marginBottom: 24, boxShadow: 'var(--shadow-sm)', width: 'fit-content', overflowX: 'auto' }}>
        {tabs.map(tab => (
          <button key={tab} onClick={() => setTab(tab)} style={{
            padding: '8px 20px', borderRadius: 8, border: 'none',
            background: activeTab === tab ? roleColor : 'transparent',
            color: activeTab === tab ? 'white' : 'var(--text-2)',
            fontWeight: 600, fontSize: 13, cursor: 'pointer',
            textTransform: 'capitalize', transition: 'all 0.2s', whiteSpace: 'nowrap'
          }}>{tab}</button>
        ))}
      </div>

      {/* ── PROFILE TAB ── */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile}>
          <Section title="Personal Information" icon="👤">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="form-input" type="text" value={profile.name}
                  onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" type="tel" value={profile.phone} placeholder="+91-9876543210"
                  onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input className="form-input" type="email" value={user.email} disabled
                style={{ background: 'var(--surface-2)', color: 'var(--text-3)', cursor: 'not-allowed' }} />
              <p className="form-error" style={{ color: 'var(--text-3)' }}>Email cannot be changed</p>
            </div>

            {user.role === 'patient' && (
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Blood Group</label>
                  <select className="form-select" value={profile.bloodGroup}
                    onChange={e => setProfile(p => ({ ...p, bloodGroup: e.target.value }))}>
                    <option value="">Select blood group</option>
                    {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input className="form-input" type="date" value={user.dateOfBirth?.split('T')[0] || ''} disabled
                    style={{ background: 'var(--surface-2)', color: 'var(--text-3)', cursor: 'not-allowed' }} />
                </div>
              </div>
            )}

            {user.role === 'patient' && (
              <div className="form-group">
                <label className="form-label">Delivery Address</label>
                <textarea className="form-textarea" value={profile.address} placeholder="Your full address for medicine delivery"
                  onChange={e => setProfile(p => ({ ...p, address: e.target.value }))} style={{ minHeight: 80 }} />
              </div>
            )}
          </Section>

          {/* Doctor Professional Info */}
          {user.role === 'doctor' && (
            <Section title="Professional Information" icon="🩺">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Specialization</label>
                  <select className="form-select" value={profile.specialization}
                    onChange={e => setProfile(p => ({ ...p, specialization: e.target.value }))}>
                    <option value="">Select specialization</option>
                    {SPECIALIZATIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Experience (years)</label>
                  <input className="form-input" type="number" min="0" value={profile.experience}
                    onChange={e => setProfile(p => ({ ...p, experience: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">License Number</label>
                  <input className="form-input" type="text" value={profile.licenseNumber}
                    onChange={e => setProfile(p => ({ ...p, licenseNumber: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Consultation Fee (₹)</label>
                  <input className="form-input" type="number" min="0" value={profile.consultationFee}
                    onChange={e => setProfile(p => ({ ...p, consultationFee: e.target.value }))} />
                </div>
              </div>
            </Section>
          )}

          <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
            {saving ? '⏳ Saving…' : '💾 Save Changes'}
          </button>
        </form>
      )}

      {/* ── SECURITY TAB ── */}
      {activeTab === 'security' && (
        <Section title="Change Password" icon="🔐">
          <form onSubmit={handleChangePassword} style={{ maxWidth: 480 }}>
            <div className="form-group">
              <label className="form-label">Current Password *</label>
              <input className="form-input" type="password" placeholder="Enter current password"
                value={passwords.currentPassword}
                onChange={e => setPasswords(p => ({ ...p, currentPassword: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label className="form-label">New Password *</label>
              <input className="form-input" type="password" placeholder="Min. 6 characters"
                value={passwords.newPassword}
                onChange={e => setPasswords(p => ({ ...p, newPassword: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password *</label>
              <input className="form-input" type="password" placeholder="Repeat new password"
                value={passwords.confirmPassword}
                onChange={e => setPasswords(p => ({ ...p, confirmPassword: e.target.value }))} required />
            </div>
            {passwords.newPassword && passwords.confirmPassword && passwords.newPassword !== passwords.confirmPassword && (
              <div className="alert alert-error" style={{ marginBottom: 16 }}>⚠️ Passwords do not match</div>
            )}
            <button type="submit" className="btn btn-primary" disabled={pwSaving}>
              {pwSaving ? '⏳ Changing…' : '🔐 Change Password'}
            </button>
          </form>

          <div style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--border)' }}>
            <h4 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Account Information</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              {[
                { label: 'Account Role', value: user.role, icon: '👤' },
                { label: 'Account Status', value: user.isActive !== false ? 'Active' : 'Inactive', icon: '✅' },
                { label: 'Email', value: user.email, icon: '✉️' },
                { label: 'Member Since', value: user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A', icon: '📅' }
              ].map(item => (
                <div key={item.label} style={{ background: 'var(--surface-2)', borderRadius: 10, padding: '14px 16px' }}>
                  <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 4 }}>{item.icon} {item.label}</div>
                  <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>{item.value}</div>
                </div>
              ))}
            </div>
          </div>
        </Section>
      )}

      {/* ── AVAILABILITY TAB (doctor only) ── */}
      {activeTab === 'availability' && user.role === 'doctor' && (
        <form onSubmit={handleSaveProfile}>
          <Section title="Weekly Availability" icon="📅">
            <p style={{ color: 'var(--text-3)', fontSize: 14, marginBottom: 20 }}>
              Set your available days and consultation hours. Patients can only book during these times.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {DAYS.map(day => {
                const slot = availability.find(a => a.day === day);
                const active = !!slot;
                return (
                  <div key={day} style={{
                    display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap',
                    padding: '14px 16px', border: `2px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                    borderRadius: 10, background: active ? 'var(--primary-light)' : 'var(--surface-2)',
                    transition: 'all 0.2s'
                  }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', minWidth: 120 }}>
                      <input type="checkbox" checked={active} onChange={() => toggleDay(day)}
                        style={{ width: 18, height: 18, accentColor: 'var(--primary)' }} />
                      <span style={{ fontWeight: 600, fontSize: 14, color: active ? 'var(--primary)' : 'var(--text-2)' }}>{day}</span>
                    </label>
                    {active && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <input type="time" value={slot.startTime} className="form-input"
                          onChange={e => updateDayTime(day, 'startTime', e.target.value)}
                          style={{ width: 130 }} />
                        <span style={{ color: 'var(--text-3)' }}>to</span>
                        <input type="time" value={slot.endTime} className="form-input"
                          onChange={e => updateDayTime(day, 'endTime', e.target.value)}
                          style={{ width: 130 }} />
                      </div>
                    )}
                    {!active && <span style={{ color: 'var(--text-3)', fontSize: 13 }}>Not available</span>}
                  </div>
                );
              })}
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving} style={{ marginTop: 20 }}>
              {saving ? '⏳ Saving…' : '💾 Save Availability'}
            </button>
          </Section>
        </form>
      )}

      {/* ── MEDICAL HISTORY TAB (patient only) ── */}
      {activeTab === 'medical' && user.role === 'patient' && (
        <form onSubmit={handleSaveProfile}>
          <Section title="Medical History" icon="🏥">
            <p style={{ color: 'var(--text-3)', fontSize: 14, marginBottom: 16 }}>
              Add your known medical conditions, allergies, and past diagnoses. Doctors can view this during consultations.
            </p>
            <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
              <input className="form-input" type="text" placeholder="e.g. Hypertension, Type 2 Diabetes, Penicillin Allergy"
                value={historyInput} onChange={e => setHistoryInput(e.target.value)}
                onKeyPress={e => { if (e.key === 'Enter') { e.preventDefault(); addHistory(); } }} />
              <button type="button" onClick={addHistory} className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>+ Add</button>
            </div>
            {medicalHistory.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px 20px', color: 'var(--text-3)', fontSize: 14 }}>
                No medical history added yet
              </div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {medicalHistory.map((item, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--primary-light)', color: 'var(--primary)', padding: '6px 14px', borderRadius: 20, fontSize: 14 }}>
                    <span>{item}</span>
                    <button type="button" onClick={() => removeHistory(i)}
                      style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--primary)', fontSize: 16, lineHeight: 1, padding: 0 }}>×</button>
                  </div>
                ))}
              </div>
            )}
            <button type="submit" className="btn btn-primary" disabled={saving} style={{ marginTop: 20 }}>
              {saving ? '⏳ Saving…' : '💾 Save Medical History'}
            </button>
          </Section>
        </form>
      )}
    </DashboardLayout>
  );
}
