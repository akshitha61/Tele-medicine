// ============================================================
// src/pages/BookAppointmentPage.js
// ============================================================

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/shared/DashboardLayout';
import { appointmentsAPI } from '../utils/api';
import toast from 'react-hot-toast';

const TIME_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM',
  '04:30 PM', '05:00 PM', '05:30 PM', '06:00 PM'
];

const SPECIALIZATIONS = [
  'All', 'General Physician', 'Cardiologist', 'Dermatologist', 'Orthopedic',
  'Pediatrician', 'Neurologist', 'Gynecologist', 'ENT Specialist',
  'Ophthalmologist', 'Psychiatrist', 'Oncologist'
];

export default function BookAppointmentPage() {
  const [doctors, setDoctors] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const [specialization, setSpecialization] = useState('All');
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ date: '', timeSlot: '', type: 'video', symptoms: '' });
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDoctors();
  }, []);

  useEffect(() => {
    let result = doctors;
    if (specialization !== 'All') result = result.filter(d => d.specialization === specialization);
    if (search) result = result.filter(d => d.name.toLowerCase().includes(search.toLowerCase()) || d.specialization.toLowerCase().includes(search.toLowerCase()));
    setFiltered(result);
  }, [doctors, search, specialization]);

  const fetchDoctors = async () => {
    try {
      const res = await appointmentsAPI.getDoctors();
      setDoctors(res.data.doctors || []);
      setFiltered(res.data.doctors || []);
    } catch { toast.error('Failed to load doctors'); }
    finally { setLoading(false); }
  };

  const handleBook = async (e) => {
    e.preventDefault();
    if (!selected) { toast.error('Please select a doctor'); return; }
    if (!form.date || !form.timeSlot) { toast.error('Please select date and time'); return; }

    // Prevent past dates
    if (new Date(form.date) < new Date(new Date().toDateString())) {
      toast.error('Please select a future date');
      return;
    }

    setBooking(true);
    try {
      await appointmentsAPI.book({ doctorId: selected._id, ...form });
      toast.success('Appointment booked successfully! 🎉');
      navigate('/patient/appointments');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed');
    } finally {
      setBooking(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <DashboardLayout title="Book Appointment 📅" subtitle="Find and schedule a consultation with our doctors">
      <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 380px' : '1fr', gap: 24, alignItems: 'start' }}>
        {/* Doctor Selection */}
        <div>
          {/* Search & Filter */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <input
                type="text" className="form-input" placeholder="🔍 Search by name or specialization..."
                value={search} onChange={e => setSearch(e.target.value)}
                style={{ flex: 1, minWidth: 200 }}
              />
              <select className="form-select" value={specialization} onChange={e => setSpecialization(e.target.value)} style={{ minWidth: 200 }}>
                {SPECIALIZATIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="loading-spinner"><div className="spinner" /></div>
          ) : filtered.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <div className="empty-icon">👨‍⚕️</div>
                <h3>No doctors found</h3>
                <p>Try adjusting your filters</p>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {filtered.map(doc => (
                <div
                  key={doc._id}
                  onClick={() => setSelected(selected?._id === doc._id ? null : doc)}
                  className="card"
                  style={{
                    cursor: 'pointer', transition: 'all 0.2s',
                    borderColor: selected?._id === doc._id ? 'var(--primary)' : 'var(--border)',
                    borderWidth: selected?._id === doc._id ? 2 : 1,
                    background: selected?._id === doc._id ? 'var(--primary-light)' : 'var(--surface)'
                  }}
                >
                  <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                    {/* Avatar */}
                    <div style={{
                      width: 56, height: 56, borderRadius: '50%', flexShrink: 0,
                      background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'white', fontSize: 22, fontWeight: 700
                    }}>
                      {doc.name.charAt(0)}
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <div>
                          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 2 }}>{doc.name}</h3>
                          <span style={{ fontSize: 13, background: 'var(--primary-light)', color: 'var(--primary)', padding: '2px 10px', borderRadius: 20, fontWeight: 600 }}>
                            {doc.specialization}
                          </span>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--secondary)' }}>₹{doc.consultationFee}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-3)' }}>per session</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 16, marginTop: 12, flexWrap: 'wrap' }}>
                        <div style={{ fontSize: 13, color: 'var(--text-2)' }}>
                          ⭐ <strong>{doc.experience || 0}</strong> years exp.
                        </div>
                        {doc.phone && (
                          <div style={{ fontSize: 13, color: 'var(--text-2)' }}>📞 {doc.phone}</div>
                        )}
                      </div>

                      {doc.availability?.length > 0 && (
                        <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {doc.availability.map((a, i) => (
                            <span key={i} style={{ fontSize: 11, background: 'var(--surface-2)', border: '1px solid var(--border)', padding: '2px 8px', borderRadius: 6 }}>
                              {a.day}: {a.startTime}–{a.endTime}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {selected?._id === doc._id && (
                    <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px dashed var(--primary)', color: 'var(--primary)', fontSize: 13, fontWeight: 600, textAlign: 'center' }}>
                      ✓ Selected — Fill in appointment details on the right →
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Booking Form */}
        {selected && (
          <div className="card" style={{ position: 'sticky', top: 24 }}>
            <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>Book with {selected.name}</h3>
            <p style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 20 }}>{selected.specialization}</p>

            <form onSubmit={handleBook}>
              <div className="form-group">
                <label className="form-label">Consultation Type</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['video', 'chat'].map(t => (
                    <button
                      key={t} type="button"
                      onClick={() => setForm(f => ({ ...f, type: t }))}
                      style={{
                        flex: 1, padding: '10px', borderRadius: 8, border: '2px solid',
                        borderColor: form.type === t ? 'var(--primary)' : 'var(--border)',
                        background: form.type === t ? 'var(--primary-light)' : 'var(--surface)',
                        color: form.type === t ? 'var(--primary)' : 'var(--text-2)',
                        fontWeight: 600, fontSize: 13, cursor: 'pointer', fontFamily: 'Outfit, sans-serif'
                      }}
                    >
                      {t === 'video' ? '📹 Video Call' : '💬 Chat Only'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Appointment Date *</label>
                <input type="date" className="form-input" min={today} value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required />
              </div>

              <div className="form-group">
                <label className="form-label">Time Slot *</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
                  {TIME_SLOTS.map(slot => (
                    <button
                      key={slot} type="button"
                      onClick={() => setForm(f => ({ ...f, timeSlot: slot }))}
                      style={{
                        padding: '8px', borderRadius: 8, border: '1.5px solid',
                        borderColor: form.timeSlot === slot ? 'var(--primary)' : 'var(--border)',
                        background: form.timeSlot === slot ? 'var(--primary)' : 'var(--surface)',
                        color: form.timeSlot === slot ? 'white' : 'var(--text-2)',
                        fontWeight: 500, fontSize: 12, cursor: 'pointer', fontFamily: 'Outfit, sans-serif'
                      }}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Describe Symptoms (optional)</label>
                <textarea className="form-textarea" placeholder="Briefly describe your symptoms or reason for consultation..."
                  value={form.symptoms} onChange={e => setForm(f => ({ ...f, symptoms: e.target.value }))}
                  style={{ minHeight: 90 }} />
              </div>

              {/* Fee Summary */}
              <div style={{ background: 'var(--surface-2)', borderRadius: 10, padding: '14px 16px', marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span>Consultation Fee</span><span>₹{selected.consultationFee}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 15, marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                  <span>Total</span><span style={{ color: 'var(--primary)' }}>₹{selected.consultationFee}</span>
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={booking}>
                {booking ? '⏳ Booking...' : '📅 Confirm Appointment'}
              </button>
              <button type="button" onClick={() => setSelected(null)} className="btn btn-ghost btn-full" style={{ marginTop: 8 }}>
                Change Doctor
              </button>
            </form>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
