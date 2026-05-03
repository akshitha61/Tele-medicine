// ============================================================
// src/pages/PrescriptionsPage.js
// ============================================================

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/shared/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { prescriptionsAPI } from '../utils/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

function PrescriptionCard({ prescription, role, onOrderMedicines }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      {/* Header */}
      <div
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', cursor: 'pointer' }}
        onClick={() => setExpanded(!expanded)}
      >
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10, background: 'var(--primary-light)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0
            }}>📋</div>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>{prescription.diagnosis}</h3>
              <div style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 2 }}>
                {role === 'patient' ? `Dr. ${prescription.doctor?.name} • ${prescription.doctor?.specialization}` : `Patient: ${prescription.patient?.name}`}
                {' • '}{format(new Date(prescription.createdAt), 'MMM dd, yyyy')}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {prescription.medicines.map((m, i) => (
              <span key={i} style={{ fontSize: 12, background: 'var(--surface-2)', border: '1px solid var(--border)', padding: '3px 10px', borderRadius: 20 }}>
                💊 {m.name}
              </span>
            ))}
          </div>
        </div>
        <span style={{ fontSize: 18, color: 'var(--text-3)', marginLeft: 12 }}>{expanded ? '▲' : '▼'}</span>
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
          {/* Doctor/Patient Info */}
          <div style={{ background: 'var(--surface-2)', borderRadius: 10, padding: '16px', marginBottom: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              {role === 'patient' ? (
                <>
                  <div><span style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 600 }}>PRESCRIBED BY</span><div style={{ fontWeight: 600, marginTop: 2 }}>Dr. {prescription.doctor?.name}</div></div>
                  <div><span style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 600 }}>SPECIALIZATION</span><div style={{ fontWeight: 600, marginTop: 2 }}>{prescription.doctor?.specialization}</div></div>
                  <div><span style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 600 }}>LICENSE NO.</span><div style={{ fontWeight: 600, marginTop: 2 }}>{prescription.doctor?.licenseNumber || 'N/A'}</div></div>
                </>
              ) : (
                <>
                  <div><span style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 600 }}>PATIENT</span><div style={{ fontWeight: 600, marginTop: 2 }}>{prescription.patient?.name}</div></div>
                  <div><span style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 600 }}>EMAIL</span><div style={{ fontWeight: 600, marginTop: 2 }}>{prescription.patient?.email}</div></div>
                </>
              )}
              <div><span style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 600 }}>DATE</span><div style={{ fontWeight: 600, marginTop: 2 }}>{format(new Date(prescription.createdAt), 'MMMM dd, yyyy')}</div></div>
              {prescription.followUpDate && (
                <div>
                  <span style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 600 }}>FOLLOW-UP</span>
                  <div style={{ fontWeight: 600, color: 'var(--error)', marginTop: 2 }}>{format(new Date(prescription.followUpDate), 'MMM dd, yyyy')}</div>
                </div>
              )}
            </div>
          </div>

          {/* Medicines */}
          <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>💊 Prescribed Medicines</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
            {prescription.medicines.map((med, i) => (
              <div key={i} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: '14px 16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 600 }}>MEDICINE</div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--primary)' }}>{med.name}</div>
                </div>
                {med.dosage && <div><div style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 600 }}>DOSAGE</div><div style={{ fontWeight: 600 }}>{med.dosage}</div></div>}
                {med.frequency && <div><div style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 600 }}>FREQUENCY</div><div style={{ fontWeight: 600 }}>{med.frequency}</div></div>}
                {med.duration && <div><div style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 600 }}>DURATION</div><div style={{ fontWeight: 600 }}>{med.duration}</div></div>}
                {med.instructions && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 600 }}>INSTRUCTIONS</div>
                    <div style={{ fontWeight: 500, color: 'var(--text-2)' }}>{med.instructions}</div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {prescription.advice && (
            <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 10, padding: '14px 16px', marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#92400e', marginBottom: 4 }}>⚠️ DOCTOR'S ADVICE</div>
              <div style={{ fontSize: 14, color: '#78350f' }}>{prescription.advice}</div>
            </div>
          )}

          {role === 'patient' && (
            <button
              onClick={() => onOrderMedicines(prescription.medicines)}
              className="btn btn-primary"
            >
              💊 Order These Medicines
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function PrescriptionsPage() {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await prescriptionsAPI.getMy();
        setPrescriptions(res.data.prescriptions || []);
      } catch { toast.error('Failed to load prescriptions'); }
      finally { setLoading(false); }
    };
    fetch();
  }, []);

  const handleOrderMedicines = (medicines) => {
    // Add each medicine to cart (they'll need to find them in pharmacy)
    toast.success(`Opening pharmacy with ${medicines.length} medicine(s) to order`);
    // In a real app, we'd pre-load the cart
    window.location.href = '/pharmacy';
  };

  const filtered = search
    ? prescriptions.filter(p =>
        p.diagnosis.toLowerCase().includes(search.toLowerCase()) ||
        p.medicines.some(m => m.name.toLowerCase().includes(search.toLowerCase()))
      )
    : prescriptions;

  if (loading) return (
    <DashboardLayout>
      <div className="loading-spinner"><div className="spinner" /></div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout
      title="Prescriptions 📋"
      subtitle={user.role === 'patient' ? 'Your medical prescriptions' : 'Prescriptions you have issued'}
    >
      {/* Search */}
      <div style={{ marginBottom: 20 }}>
        <input
          type="text" className="form-input" placeholder="🔍 Search by diagnosis or medicine name..."
          value={search} onChange={e => setSearch(e.target.value)}
          style={{ maxWidth: 400 }}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <h3>No prescriptions found</h3>
            <p>{user.role === 'patient' ? 'Complete a consultation to receive prescriptions' : 'Issue prescriptions from the appointments page'}</p>
            {user.role === 'patient' && (
              <Link to="/patient/book-appointment" className="btn btn-primary" style={{ marginTop: 16 }}>
                Book Appointment
              </Link>
            )}
          </div>
        </div>
      ) : (
        <>
          <p style={{ color: 'var(--text-3)', fontSize: 13, marginBottom: 16 }}>
            Showing {filtered.length} prescription{filtered.length !== 1 ? 's' : ''}
          </p>
          {filtered.map(p => (
            <PrescriptionCard key={p._id} prescription={p} role={user.role} onOrderMedicines={handleOrderMedicines} />
          ))}
        </>
      )}
    </DashboardLayout>
  );
}
