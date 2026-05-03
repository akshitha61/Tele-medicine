// ============================================================
// src/pages/PatientDashboard.js
// ============================================================

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../components/shared/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { appointmentsAPI, prescriptionsAPI, bloodBankAPI } from '../utils/api';
import { format } from 'date-fns';

const StatusBadge = ({ status }) => (
  <span className={`badge badge-${status}`} style={{ textTransform: 'capitalize' }}>{status}</span>
);

export default function PatientDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [bloodBank, setBloodBank] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [apptRes, prescRes, bbRes] = await Promise.all([
          appointmentsAPI.getMyAppointments(),
          prescriptionsAPI.getMy(),
          bloodBankAPI.getAll()
        ]);
        setAppointments(apptRes.data.appointments || []);
        setPrescriptions(prescRes.data.prescriptions || []);
        setBloodBank(bbRes.data.bloodBank || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const upcoming = appointments.filter(a => ['pending', 'confirmed'].includes(a.status));
  const myBloodGroup = bloodBank.find(b => b.bloodGroup === user.bloodGroup);

  if (loading) return (
    <DashboardLayout>
      <div className="loading-spinner"><div className="spinner" /></div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout
      title={`Good day, ${user.name.split(' ')[0]}! 👋`}
      subtitle="Here's your health overview"
    >
      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#dbeafe' }}>📅</div>
          <div className="stat-info">
            <div className="stat-value">{upcoming.length}</div>
            <div className="stat-label">Upcoming Appointments</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#d1fae5' }}>📋</div>
          <div className="stat-info">
            <div className="stat-value">{prescriptions.length}</div>
            <div className="stat-label">Prescriptions</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#ede9fe' }}>✅</div>
          <div className="stat-info">
            <div className="stat-value">{appointments.filter(a => a.status === 'completed').length}</div>
            <div className="stat-label">Completed Visits</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fee2e2' }}>🩸</div>
          <div className="stat-info">
            <div className="stat-value">{myBloodGroup?.availableUnits || 0}</div>
            <div className="stat-label">My Blood Group ({user.bloodGroup || 'N/A'}) Units</div>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ gap: 24 }}>
        {/* Upcoming Appointments */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">📅 Upcoming Appointments</h3>
            <Link to="/patient/book-appointment" className="btn btn-primary btn-sm">+ Book</Link>
          </div>
          {upcoming.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📅</div>
              <h3>No upcoming appointments</h3>
              <p>Book a consultation with a doctor</p>
              <Link to="/patient/book-appointment" className="btn btn-primary" style={{ marginTop: 16 }}>Book Now</Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {upcoming.slice(0, 4).map(appt => (
                <div key={appt._id} style={{
                  padding: '14px', border: '1px solid var(--border)',
                  borderRadius: 10, display: 'flex', alignItems: 'center',
                  justifyContent: 'space-between', gap: 12
                }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{appt.doctor?.name}</div>
                    <div style={{ color: 'var(--text-3)', fontSize: 12, marginTop: 2 }}>
                      {appt.doctor?.specialization} • {format(new Date(appt.date), 'MMM dd, yyyy')} at {appt.timeSlot}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <StatusBadge status={appt.status} />
                    {appt.status === 'confirmed' && (
                      <Link to={`/video/${appt._id}`} className="btn btn-secondary btn-sm">Join</Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Prescriptions */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">📋 Recent Prescriptions</h3>
            <Link to="/patient/prescriptions" className="btn btn-ghost btn-sm">View All</Link>
          </div>
          {prescriptions.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <h3>No prescriptions yet</h3>
              <p>Your doctor prescriptions will appear here</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {prescriptions.slice(0, 4).map(p => (
                <div key={p._id} style={{
                  padding: '14px', border: '1px solid var(--border)',
                  borderRadius: 10
                }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{p.diagnosis}</div>
                  <div style={{ color: 'var(--text-3)', fontSize: 12, marginTop: 2 }}>
                    Dr. {p.doctor?.name} • {format(new Date(p.createdAt), 'MMM dd, yyyy')}
                  </div>
                  <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {p.medicines.slice(0, 3).map((m, i) => (
                      <span key={i} style={{
                        fontSize: 11, background: 'var(--primary-light)',
                        color: 'var(--primary)', padding: '2px 8px', borderRadius: 20
                      }}>{m.name}</span>
                    ))}
                    {p.medicines.length > 3 && <span style={{ fontSize: 11, color: 'var(--text-3)' }}>+{p.medicines.length - 3} more</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card" style={{ marginTop: 24 }}>
        <h3 className="card-title" style={{ marginBottom: 16 }}>⚡ Quick Actions</h3>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link to="/patient/book-appointment" className="btn btn-primary">📅 Book Appointment</Link>
          <Link to="/pharmacy" className="btn btn-secondary">💊 Order Medicine</Link>
          <Link to="/blood-bank" className="btn btn-outline">🩸 Check Blood Bank</Link>
          <Link to="/patient/prescriptions" className="btn btn-ghost">📋 View Prescriptions</Link>
        </div>
      </div>
    </DashboardLayout>
  );
}
