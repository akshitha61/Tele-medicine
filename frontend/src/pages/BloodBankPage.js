// ============================================================
// src/pages/BloodBankPage.js
// ============================================================

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/shared/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { bloodBankAPI } from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const BLOOD_COLORS = {
  'A+': '#fee2e2', 'A-': '#fecaca', 'B+': '#fef3c7', 'B-': '#fde68a',
  'AB+': '#ede9fe', 'AB-': '#ddd6fe', 'O+': '#dbeafe', 'O-': '#bfdbfe'
};

const BLOOD_TEXT = {
  'A+': '#991b1b', 'A-': '#7f1d1d', 'B+': '#92400e', 'B-': '#78350f',
  'AB+': '#5b21b6', 'AB-': '#4c1d95', 'O+': '#1e40af', 'O-': '#1e3a8a'
};

// ─── Blood Request Modal ───────────────────────────────────────
function BloodRequestModal({ onClose, onSuccess }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    bloodGroup: user.bloodGroup || '',
    unitsRequired: 1,
    urgency: 'normal',
    hospital: '',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await bloodBankAPI.requestBlood(form);
      toast.success('Blood request submitted! Admin will review shortly.');
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">🩸 Request Blood</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Blood Group Required *</label>
              <select className="form-select" value={form.bloodGroup} onChange={e => setForm(f => ({ ...f, bloodGroup: e.target.value }))} required>
                <option value="">Select blood group</option>
                {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Units Required *</label>
              <input type="number" className="form-input" min="1" max="10"
                value={form.unitsRequired} onChange={e => setForm(f => ({ ...f, unitsRequired: e.target.value }))} required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Urgency Level *</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {['normal', 'urgent', 'critical'].map(u => (
                <button key={u} type="button" onClick={() => setForm(f => ({ ...f, urgency: u }))}
                  style={{
                    flex: 1, padding: '10px', borderRadius: 8, border: '2px solid',
                    borderColor: form.urgency === u ? (u === 'critical' ? '#e53e3e' : u === 'urgent' ? '#d69e2e' : 'var(--primary)') : 'var(--border)',
                    background: form.urgency === u ? (u === 'critical' ? '#fee2e2' : u === 'urgent' ? '#fef3c7' : 'var(--primary-light)') : 'var(--surface)',
                    color: form.urgency === u ? (u === 'critical' ? '#991b1b' : u === 'urgent' ? '#92400e' : 'var(--primary)') : 'var(--text-2)',
                    cursor: 'pointer', fontWeight: 600, fontSize: 13, fontFamily: 'Outfit, sans-serif',
                    textTransform: 'capitalize', transition: 'all 0.2s'
                  }}>
                  {u === 'normal' ? '🟢' : u === 'urgent' ? '🟡' : '🔴'} {u}
                </button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Hospital / Location</label>
            <input type="text" className="form-input" placeholder="Hospital name and address"
              value={form.hospital} onChange={e => setForm(f => ({ ...f, hospital: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Additional Notes</label>
            <textarea className="form-textarea" placeholder="Any special requirements..."
              value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} style={{ minHeight: 80 }} />
          </div>

          {form.urgency === 'critical' && (
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              ⚠️ For life-threatening emergencies, please also call emergency services: <strong>108</strong>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10 }}>
            <button type="submit" className="btn btn-danger" disabled={submitting} style={{ flex: 1 }}>
              {submitting ? '⏳ Submitting...' : '🩸 Submit Request'}
            </button>
            <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Admin Stock Update Modal ──────────────────────────────────
function StockUpdateModal({ bloodGroup, currentUnits, onClose, onUpdate }) {
  const [units, setUnits] = useState(currentUnits);
  const [operation, setOperation] = useState('set');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await bloodBankAPI.updateStock(bloodGroup, { units: parseInt(units), operation });
      toast.success('Blood stock updated!');
      onUpdate();
      onClose();
    } catch { toast.error('Failed to update stock'); }
    finally { setSaving(false); }
  };

  const preview = operation === 'set' ? units : operation === 'add' ? currentUnits + parseInt(units || 0) : Math.max(0, currentUnits - parseInt(units || 0));

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 420 }}>
        <div className="modal-header">
          <h2 className="modal-title">🩸 Update {bloodGroup} Stock</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {['set', 'add', 'subtract'].map(op => (
            <button key={op} type="button" onClick={() => setOperation(op)} style={{
              flex: 1, padding: '8px', borderRadius: 8, border: '2px solid',
              borderColor: operation === op ? 'var(--primary)' : 'var(--border)',
              background: operation === op ? 'var(--primary-light)' : 'transparent',
              color: operation === op ? 'var(--primary)' : 'var(--text-2)',
              cursor: 'pointer', fontWeight: 600, fontSize: 13, fontFamily: 'Outfit, sans-serif',
              textTransform: 'capitalize'
            }}>{op}</button>
          ))}
        </div>
        <div className="form-group">
          <label className="form-label">Units</label>
          <input type="number" className="form-input" value={units}
            onChange={e => setUnits(e.target.value)} min="0" />
        </div>
        <div style={{ background: 'var(--surface-2)', borderRadius: 8, padding: '12px 16px', marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
            <span>Current:</span><strong>{currentUnits} units</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, marginTop: 6, color: 'var(--primary)', fontWeight: 700 }}>
            <span>After Update:</span><strong>{preview} units</strong>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={handleSave} className="btn btn-primary" disabled={saving} style={{ flex: 1 }}>
            {saving ? '⏳ Saving...' : '✓ Update Stock'}
          </button>
          <button onClick={onClose} className="btn btn-ghost">Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Blood Bank Page ──────────────────────────────────────
export default function BloodBankPage() {
  const { user } = useAuth();
  const [bloodBank, setBloodBank] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestModal, setRequestModal] = useState(false);
  const [stockModal, setStockModal] = useState(null); // { bloodGroup, units }
  const [activeTab, setActiveTab] = useState('availability');
  const isAdmin = user.role === 'admin';

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await bloodBankAPI.getAll();
      setBloodBank(res.data.bloodBank || []);
      if (isAdmin) {
        const reqRes = await bloodBankAPI.getAllRequests();
        setRequests(reqRes.data.requests || []);
      }
    } catch { toast.error('Failed to load blood bank data'); }
    finally { setLoading(false); }
  };

  const handleRequestStatus = async (bloodGroup, requestId, status) => {
    try {
      await bloodBankAPI.updateRequest(bloodGroup, requestId, status);
      toast.success('Request updated');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update request');
    }
  };

  const totalUnits = bloodBank.reduce((s, b) => s + b.availableUnits, 0);
  const criticalGroups = bloodBank.filter(b => b.availableUnits <= 5).length;

  return (
    <DashboardLayout title="Blood Bank 🩸" subtitle="Check blood availability and request blood units">
      {/* Stats */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fee2e2' }}>🩸</div>
          <div className="stat-info"><div className="stat-value">{totalUnits}</div><div className="stat-label">Total Units Available</div></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#d1fae5' }}>✅</div>
          <div className="stat-info"><div className="stat-value">{bloodBank.filter(b => b.availableUnits > 10).length}</div><div className="stat-label">Adequate Groups</div></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fef3c7' }}>⚠️</div>
          <div className="stat-info"><div className="stat-value">{criticalGroups}</div><div className="stat-label">Low/Critical Groups</div></div>
        </div>
        {isAdmin && (
          <div className="stat-card">
            <div className="stat-icon" style={{ background: '#ede9fe' }}>📋</div>
            <div className="stat-info"><div className="stat-value">{requests.filter(r => r.status === 'pending').length}</div><div className="stat-label">Pending Requests</div></div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, background: 'var(--surface)', padding: 4, borderRadius: 12, marginBottom: 24, boxShadow: 'var(--shadow-sm)', width: 'fit-content' }}>
        {['availability', ...(isAdmin ? ['requests'] : [])].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            padding: '8px 24px', borderRadius: 8, border: 'none',
            background: activeTab === tab ? '#e53e3e' : 'transparent',
            color: activeTab === tab ? 'white' : 'var(--text-2)',
            fontWeight: 600, fontSize: 13, cursor: 'pointer', textTransform: 'capitalize', transition: 'all 0.2s'
          }}>{tab === 'availability' ? '🩸 Availability' : '📋 Requests'}</button>
        ))}
      </div>

      {activeTab === 'availability' && (
        <>
          {user.role === 'patient' && (
            <div style={{ marginBottom: 20 }}>
              <button onClick={() => setRequestModal(true)} className="btn btn-danger btn-lg">
                🩸 Request Blood
              </button>
            </div>
          )}

          {/* Emergency Info */}
          <div className="alert alert-warning" style={{ marginBottom: 20 }}>
            🚨 <strong>Emergency?</strong> Call 104 (Blood Bank Helpline) or 108 (Emergency Services)
          </div>

          {loading ? (
            <div className="loading-spinner"><div className="spinner" /></div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
              {bloodBank.map(bb => (
                <div key={bb._id} style={{
                  background: BLOOD_COLORS[bb.bloodGroup] || '#f1f5f9',
                  border: `2px solid ${BLOOD_TEXT[bb.bloodGroup] || '#475569'}33`,
                  borderRadius: 16, padding: '24px 20px', textAlign: 'center',
                  transition: 'transform 0.2s'
                }}>
                  {/* Blood Group Badge */}
                  <div style={{
                    width: 72, height: 72, borderRadius: '50%', margin: '0 auto 16px',
                    background: BLOOD_TEXT[bb.bloodGroup] || '#475569',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'white', fontSize: 22, fontWeight: 900
                  }}>
                    {bb.bloodGroup}
                  </div>

                  {/* Available Units */}
                  <div style={{ fontSize: 40, fontWeight: 900, color: BLOOD_TEXT[bb.bloodGroup], lineHeight: 1 }}>
                    {bb.availableUnits}
                  </div>
                  <div style={{ fontSize: 13, color: BLOOD_TEXT[bb.bloodGroup], fontWeight: 600, marginTop: 4 }}>units available</div>

                  {/* Status */}
                  <div style={{
                    marginTop: 12, padding: '4px 12px', borderRadius: 20, display: 'inline-block',
                    fontSize: 12, fontWeight: 700,
                    background: bb.availableUnits > 10 ? '#d1fae5' : bb.availableUnits > 0 ? '#fef3c7' : '#fee2e2',
                    color: bb.availableUnits > 10 ? '#065f46' : bb.availableUnits > 0 ? '#92400e' : '#991b1b'
                  }}>
                    {bb.availableUnits > 10 ? '✅ Adequate' : bb.availableUnits > 0 ? '⚠️ Low Stock' : '🚨 Critical'}
                  </div>

                  {/* Last updated */}
                  <div style={{ fontSize: 11, color: BLOOD_TEXT[bb.bloodGroup], opacity: 0.7, marginTop: 8 }}>
                    Updated: {format(new Date(bb.lastUpdated || bb.updatedAt), 'MMM dd')}
                  </div>

                  {isAdmin && (
                    <button
                      onClick={() => setStockModal({ bloodGroup: bb.bloodGroup, units: bb.availableUnits })}
                      style={{
                        marginTop: 14, width: '100%', padding: '8px', borderRadius: 8,
                        border: `2px solid ${BLOOD_TEXT[bb.bloodGroup]}`,
                        background: 'transparent', color: BLOOD_TEXT[bb.bloodGroup],
                        cursor: 'pointer', fontWeight: 600, fontSize: 13, fontFamily: 'Outfit, sans-serif'
                      }}
                    >✏️ Update Stock</button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Compatibility Guide */}
          <div className="card" style={{ marginTop: 24 }}>
            <h3 className="card-title" style={{ marginBottom: 16 }}>📊 Blood Type Compatibility Guide</h3>
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Blood Type</th>
                    <th>Can Donate To</th>
                    <th>Can Receive From</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { type: 'O-', donateTo: 'All types (Universal Donor)', receiveFrom: 'O-' },
                    { type: 'O+', donateTo: 'O+, A+, B+, AB+', receiveFrom: 'O+, O-' },
                    { type: 'A-', donateTo: 'A-, A+, AB-, AB+', receiveFrom: 'A-, O-' },
                    { type: 'A+', donateTo: 'A+, AB+', receiveFrom: 'A+, A-, O+, O-' },
                    { type: 'B-', donateTo: 'B-, B+, AB-, AB+', receiveFrom: 'B-, O-' },
                    { type: 'B+', donateTo: 'B+, AB+', receiveFrom: 'B+, B-, O+, O-' },
                    { type: 'AB-', donateTo: 'AB-, AB+', receiveFrom: 'A-, B-, AB-, O-' },
                    { type: 'AB+', donateTo: 'AB+ (Universal Recipient)', receiveFrom: 'All types' }
                  ].map(row => (
                    <tr key={row.type}>
                      <td><span style={{ fontWeight: 800, fontSize: 15, color: '#e53e3e' }}>{row.type}</span></td>
                      <td style={{ fontSize: 13 }}>{row.donateTo}</td>
                      <td style={{ fontSize: 13 }}>{row.receiveFrom}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Admin Requests Tab */}
      {activeTab === 'requests' && isAdmin && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Blood Requests ({requests.length})</h3>
            <button onClick={fetchData} className="btn btn-ghost btn-sm">🔄 Refresh</button>
          </div>
          {requests.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">📋</div><h3>No blood requests</h3></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {requests.map((req, i) => (
                <div key={i} style={{
                  border: `2px solid ${req.urgency === 'critical' ? '#fca5a5' : req.urgency === 'urgent' ? '#fcd34d' : 'var(--border)'}`,
                  borderRadius: 10, padding: '16px',
                  background: req.urgency === 'critical' ? '#fff5f5' : req.urgency === 'urgent' ? '#fffbeb' : 'var(--surface)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: 22, fontWeight: 900, color: '#e53e3e' }}>{req.bloodGroup}</span>
                        <span className={`badge badge-${req.urgency}`}>{req.urgency}</span>
                        <span className={`badge badge-${req.status}`} style={{ textTransform: 'capitalize' }}>{req.status}</span>
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>{req.patientName}</div>
                      <div style={{ fontSize: 13, color: 'var(--text-3)' }}>
                        {req.unitsRequired} units needed
                        {req.hospital && ` • ${req.hospital}`}
                        {' • '}{format(new Date(req.requestedAt), 'MMM dd, HH:mm')}
                      </div>
                      {req.notes && <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 4 }}>📝 {req.notes}</div>}
                    </div>
                    {req.status === 'pending' && (
                      <div style={{ display: 'flex', gap: 8, height: 'fit-content' }}>
                        <button onClick={() => handleRequestStatus(req.bloodGroup, req._id, 'fulfilled')} className="btn btn-secondary btn-sm">✓ Fulfill</button>
                        <button onClick={() => handleRequestStatus(req.bloodGroup, req._id, 'approved')} className="btn btn-outline btn-sm">Approve</button>
                        <button onClick={() => handleRequestStatus(req.bloodGroup, req._id, 'rejected')} className="btn btn-danger btn-sm">Reject</button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {requestModal && (
        <BloodRequestModal onClose={() => setRequestModal(false)} onSuccess={fetchData} />
      )}
      {stockModal && (
        <StockUpdateModal
          bloodGroup={stockModal.bloodGroup}
          currentUnits={stockModal.units}
          onClose={() => setStockModal(null)}
          onUpdate={fetchData}
        />
      )}
    </DashboardLayout>
  );
}
