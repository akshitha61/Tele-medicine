// ============================================================
// src/pages/AppointmentsPage.js - View & Manage Appointments
// ============================================================

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../components/shared/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { appointmentsAPI, prescriptionsAPI } from '../utils/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  pending: '#fef3c7', confirmed: '#d1fae5', completed: '#dbeafe',
  cancelled: '#fee2e2', ongoing: '#ede9fe'
};

const StatusBadge = ({ status }) => (
  <span className={`badge badge-${status}`} style={{ textTransform: 'capitalize' }}>{status}</span>
);

// ─── Prescription Modal ────────────────────────────────────────
function PrescriptionModal({ appointment, onClose, onSuccess }) {
  const [form, setForm] = useState({
    diagnosis: '',
    medicines: [{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }],
    advice: '',
    followUpDate: ''
  });
  const [loading, setLoading] = useState(false);

  const addMedicine = () => setForm(f => ({
    ...f,
    medicines: [...f.medicines, { name: '', dosage: '', frequency: '', duration: '', instructions: '' }]
  }));

  const removeMedicine = (i) => setForm(f => ({
    ...f, medicines: f.medicines.filter((_, idx) => idx !== i)
  }));

  const updateMedicine = (i, field, value) => setForm(f => ({
    ...f,
    medicines: f.medicines.map((m, idx) => idx === i ? { ...m, [field]: value } : m)
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.diagnosis || form.medicines.some(m => !m.name)) {
      toast.error('Fill diagnosis and all medicine names');
      return;
    }
    setLoading(true);
    try {
      await prescriptionsAPI.create({
        appointmentId: appointment._id,
        patientId: appointment.patient._id,
        ...form
      });
      await appointmentsAPI.updateStatus(appointment._id, 'completed');
      toast.success('Prescription created & appointment completed!');
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create prescription');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 680 }}>
        <div className="modal-header">
          <h2 className="modal-title">📋 Write E-Prescription</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div style={{ background: 'var(--primary-light)', borderRadius: 8, padding: '12px 16px', marginBottom: 20, fontSize: 14 }}>
          <strong>Patient:</strong> {appointment.patient?.name} &nbsp;|&nbsp;
          <strong>Date:</strong> {format(new Date(appointment.date), 'MMM dd, yyyy')}
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Diagnosis *</label>
            <textarea className="form-textarea" placeholder="Primary diagnosis..." value={form.diagnosis}
              onChange={e => setForm(f => ({ ...f, diagnosis: e.target.value }))} required style={{ minHeight: 70 }} />
          </div>

          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <label className="form-label" style={{ marginBottom: 0 }}>Medicines *</label>
              <button type="button" onClick={addMedicine} className="btn btn-outline btn-sm">+ Add Medicine</button>
            </div>
            {form.medicines.map((med, i) => (
              <div key={i} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 16, marginBottom: 12, background: 'var(--surface-2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>Medicine {i + 1}</span>
                  {i > 0 && <button type="button" onClick={() => removeMedicine(i)} style={{ border: 'none', background: 'none', color: 'var(--error)', cursor: 'pointer', fontSize: 16 }}>🗑</button>}
                </div>
                <div className="form-row">
                  <div className="form-group" style={{ marginBottom: 10 }}>
                    <label className="form-label">Medicine Name *</label>
                    <input type="text" className="form-input" placeholder="e.g. Paracetamol 500mg"
                      value={med.name} onChange={e => updateMedicine(i, 'name', e.target.value)} required />
                  </div>
                  <div className="form-group" style={{ marginBottom: 10 }}>
                    <label className="form-label">Dosage</label>
                    <input type="text" className="form-input" placeholder="e.g. 1 tablet"
                      value={med.dosage} onChange={e => updateMedicine(i, 'dosage', e.target.value)} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group" style={{ marginBottom: 10 }}>
                    <label className="form-label">Frequency</label>
                    <input type="text" className="form-input" placeholder="e.g. 3 times a day"
                      value={med.frequency} onChange={e => updateMedicine(i, 'frequency', e.target.value)} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 10 }}>
                    <label className="form-label">Duration</label>
                    <input type="text" className="form-input" placeholder="e.g. 7 days"
                      value={med.duration} onChange={e => updateMedicine(i, 'duration', e.target.value)} />
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Special Instructions</label>
                  <input type="text" className="form-input" placeholder="e.g. Take after meals"
                    value={med.instructions} onChange={e => updateMedicine(i, 'instructions', e.target.value)} />
                </div>
              </div>
            ))}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">General Advice</label>
              <textarea className="form-textarea" placeholder="Diet, rest, lifestyle advice..."
                value={form.advice} onChange={e => setForm(f => ({ ...f, advice: e.target.value }))} style={{ minHeight: 70 }} />
            </div>
            <div className="form-group">
              <label className="form-label">Follow-up Date</label>
              <input type="date" className="form-input" value={form.followUpDate}
                onChange={e => setForm(f => ({ ...f, followUpDate: e.target.value }))} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ flex: 1 }}>
              {loading ? '⏳ Saving...' : '📋 Create Prescription'}
            </button>
            <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Chat Modal ────────────────────────────────────────────────
function ChatModal({ appointment, user, onClose }) {
  const [messages, setMessages] = useState(appointment.chatMessages || []);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const send = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      const res = await appointmentsAPI.sendChat(appointment._id, text.trim());
      setMessages(res.data.chatMessages);
      setText('');
    } catch { toast.error('Failed to send'); }
    finally { setSending(false); }
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 520, display: 'flex', flexDirection: 'column', height: '75vh' }}>
        <div className="modal-header">
          <h2 className="modal-title">💬 Consultation Chat</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, padding: '4px 0', marginBottom: 16 }}>
          {messages.length === 0 && (
            <div className="empty-state"><div className="empty-icon">💬</div><h3>No messages yet</h3><p>Start the conversation</p></div>
          )}
          {messages.map((m, i) => {
            const isMe = m.sender?.toString() === user._id?.toString() || m.senderName === user.name;
            return (
              <div key={i} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                <div style={{
                  maxWidth: '75%', padding: '10px 14px', borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  background: isMe ? 'var(--primary)' : 'var(--surface-2)',
                  color: isMe ? 'white' : 'var(--text)', border: isMe ? 'none' : '1px solid var(--border)'
                }}>
                  {!isMe && <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 4, opacity: 0.7 }}>{m.senderName}</div>}
                  <div style={{ fontSize: 14 }}>{m.message}</div>
                  <div style={{ fontSize: 10, opacity: 0.6, marginTop: 4, textAlign: 'right' }}>
                    {format(new Date(m.timestamp), 'HH:mm')}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <input type="text" className="form-input" placeholder="Type a message..." value={text}
            onChange={e => setText(e.target.value)}
            onKeyPress={e => e.key === 'Enter' && send()} />
          <button onClick={send} disabled={sending} className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>Send</button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Appointments Page ────────────────────────────────────
export default function AppointmentsPage() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [prescriptionModal, setPrescriptionModal] = useState(null);
  const [chatModal, setChatModal] = useState(null);

  useEffect(() => { fetchAppointments(); }, []);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const res = await appointmentsAPI.getMyAppointments();
      setAppointments(res.data.appointments || []);
    } catch (err) { toast.error('Failed to load appointments'); }
    finally { setLoading(false); }
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await appointmentsAPI.updateStatus(id, status);
      setAppointments(prev => prev.map(a => a._id === id ? { ...a, status } : a));
      toast.success('Status updated');
    } catch { toast.error('Failed to update status'); }
  };

  const filtered = filter === 'all' ? appointments : appointments.filter(a => a.status === filter);
  const statuses = ['all', 'pending', 'confirmed', 'ongoing', 'completed', 'cancelled'];

  if (loading) return (
    <DashboardLayout>
      <div className="loading-spinner"><div className="spinner" /></div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout
      title="Appointments 📅"
      subtitle={user.role === 'patient' ? 'Manage your medical appointments' : 'Manage your patient appointments'}
    >
      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: 4, background: 'var(--surface)', padding: 4, borderRadius: 12, marginBottom: 24, boxShadow: 'var(--shadow-sm)', overflowX: 'auto', width: 'fit-content' }}>
        {statuses.map(s => (
          <button key={s} onClick={() => setFilter(s)} style={{
            padding: '7px 16px', borderRadius: 8, border: 'none',
            background: filter === s ? 'var(--primary)' : 'transparent',
            color: filter === s ? 'white' : 'var(--text-2)',
            fontWeight: 600, fontSize: 13, cursor: 'pointer',
            textTransform: 'capitalize', transition: 'all 0.2s',
            whiteSpace: 'nowrap'
          }}>
            {s} {s !== 'all' && `(${appointments.filter(a => a.status === s).length})`}
          </button>
        ))}
      </div>

      {user.role === 'patient' && (
        <div style={{ marginBottom: 20 }}>
          <Link to="/patient/book-appointment" className="btn btn-primary">+ Book New Appointment</Link>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">📅</div>
            <h3>No {filter !== 'all' ? filter : ''} appointments</h3>
            <p>{user.role === 'patient' ? 'Book your first appointment with a doctor' : 'No appointments found'}</p>
            {user.role === 'patient' && <Link to="/patient/book-appointment" className="btn btn-primary" style={{ marginTop: 16 }}>Book Appointment</Link>}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {filtered.map(appt => (
            <div key={appt._id} className="card" style={{ borderLeft: `4px solid ${STATUS_COLORS[appt.status] ? '#' : 'var(--primary)'}` }}>
              <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                {/* Date Block */}
                <div style={{
                  background: 'var(--primary-light)', borderRadius: 10, padding: '12px 16px',
                  textAlign: 'center', minWidth: 80, flexShrink: 0
                }}>
                  <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--primary)', lineHeight: 1 }}>
                    {format(new Date(appt.date), 'dd')}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 600 }}>
                    {format(new Date(appt.date), 'MMM')}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>
                    {format(new Date(appt.date), 'yyyy')}
                  </div>
                </div>

                {/* Info */}
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                    <div>
                      <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>
                        {user.role === 'patient' ? `Dr. ${appt.doctor?.name}` : appt.patient?.name}
                      </h3>
                      <div style={{ color: 'var(--text-3)', fontSize: 13 }}>
                        {user.role === 'patient' ? appt.doctor?.specialization : `Patient`}
                        {' • '}{appt.timeSlot}
                        {' • '}{appt.type === 'video' ? '📹 Video' : '💬 Chat'}
                      </div>
                    </div>
                    <StatusBadge status={appt.status} />
                  </div>

                  {appt.symptoms && (
                    <div style={{ background: 'var(--surface-2)', borderRadius: 8, padding: '8px 12px', fontSize: 13, color: 'var(--text-2)', marginBottom: 10 }}>
                      <strong>Symptoms:</strong> {appt.symptoms}
                    </div>
                  )}

                  {appt.fee > 0 && (
                    <div style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 10 }}>
                      💰 Fee: <strong>₹{appt.fee}</strong>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {/* Video join */}
                    {['confirmed', 'ongoing'].includes(appt.status) && (
                      <Link to={`/video/${appt._id}`} className="btn btn-primary btn-sm">📹 Join Video</Link>
                    )}

                    {/* Chat */}
                    <button onClick={() => setChatModal(appt)} className="btn btn-ghost btn-sm">💬 Chat ({appt.chatMessages?.length || 0})</button>

                    {/* Doctor actions */}
                    {user.role === 'doctor' && appt.status === 'pending' && (
                      <>
                        <button onClick={() => handleStatusUpdate(appt._id, 'confirmed')} className="btn btn-secondary btn-sm">✓ Confirm</button>
                        <button onClick={() => handleStatusUpdate(appt._id, 'cancelled')} className="btn btn-danger btn-sm">✗ Cancel</button>
                      </>
                    )}
                    {user.role === 'doctor' && appt.status === 'confirmed' && (
                      <button onClick={() => setPrescriptionModal(appt)} className="btn btn-secondary btn-sm">📋 Write Prescription</button>
                    )}
                    {user.role === 'doctor' && appt.status === 'ongoing' && (
                      <>
                        <button onClick={() => setPrescriptionModal(appt)} className="btn btn-secondary btn-sm">📋 Write Prescription</button>
                        <button onClick={() => handleStatusUpdate(appt._id, 'completed')} className="btn btn-outline btn-sm">✓ Mark Complete</button>
                      </>
                    )}

                    {/* Patient actions */}
                    {user.role === 'patient' && ['pending', 'confirmed'].includes(appt.status) && (
                      <button onClick={() => handleStatusUpdate(appt._id, 'cancelled')} className="btn btn-danger btn-sm">Cancel</button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {prescriptionModal && (
        <PrescriptionModal
          appointment={prescriptionModal}
          onClose={() => setPrescriptionModal(null)}
          onSuccess={fetchAppointments}
        />
      )}
      {chatModal && (
        <ChatModal
          appointment={chatModal}
          user={user}
          onClose={() => setChatModal(null)}
        />
      )}
    </DashboardLayout>
  );
}
