// ============================================================
// src/pages/DoctorDashboard.js
// ============================================================

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../components/shared/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { appointmentsAPI, prescriptionsAPI } from '../utils/api';
import { format } from 'date-fns';

const StatusBadge = ({ status }) => (
  <span className={`badge badge-${status}`} style={{ textTransform: 'capitalize' }}>{status}</span>
);

export default function DoctorDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [apptRes, prescRes] = await Promise.all([
          appointmentsAPI.getMyAppointments(),
          prescriptionsAPI.getMy()
        ]);
        setAppointments(apptRes.data.appointments || []);
        setPrescriptions(prescRes.data.prescriptions || []);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    fetchData();
  }, []);

  const today = appointments.filter(a => {
    const apptDate = new Date(a.date);
    const todayDate = new Date();
    return apptDate.toDateString() === todayDate.toDateString();
  });

  const pending = appointments.filter(a => a.status === 'pending');
  const completed = appointments.filter(a => a.status === 'completed');

  const handleStatusUpdate = async (id, status) => {
    try {
      await appointmentsAPI.updateStatus(id, status);
      setAppointments(prev => prev.map(a => a._id === id ? { ...a, status } : a));
    } catch (err) { console.error(err); }
  };

  if (loading) return (
    <DashboardLayout>
      <div className="loading-spinner"><div className="spinner" /></div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout
      title={`Welcome, ${user.name}! 👨‍⚕️`}
      subtitle={`${user.specialization} • ${user.experience || 0} years experience`}
    >
      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fef3c7' }}>📅</div>
          <div className="stat-info">
            <div className="stat-value">{today.length}</div>
            <div className="stat-label">Today's Appointments</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fee2e2' }}>⏳</div>
          <div className="stat-info">
            <div className="stat-value">{pending.length}</div>
            <div className="stat-label">Pending Approval</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#d1fae5' }}>✅</div>
          <div className="stat-info">
            <div className="stat-value">{completed.length}</div>
            <div className="stat-label">Completed</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#dbeafe' }}>📋</div>
          <div className="stat-info">
            <div className="stat-value">{prescriptions.length}</div>
            <div className="stat-label">Prescriptions Issued</div>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ gap: 24 }}>
        {/* Pending Approvals */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">⏳ Pending Approvals</h3>
            <Link to="/doctor/appointments" className="btn btn-ghost btn-sm">View All</Link>
          </div>
          {pending.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">✅</div>
              <h3>No pending appointments</h3>
              <p>All appointments have been reviewed</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {pending.slice(0, 4).map(appt => (
                <div key={appt._id} style={{
                  padding: '14px', border: '1px solid var(--border)',
                  borderRadius: 10
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{appt.patient?.name}</div>
                      <div style={{ color: 'var(--text-3)', fontSize: 12, marginTop: 2 }}>
                        {format(new Date(appt.date), 'MMM dd')} at {appt.timeSlot}
                      </div>
                      {appt.symptoms && (
                        <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 4 }}>
                          💬 {appt.symptoms.substring(0, 60)}...
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      onClick={() => handleStatusUpdate(appt._id, 'confirmed')}
                      className="btn btn-secondary btn-sm"
                    >✓ Confirm</button>
                    <button
                      onClick={() => handleStatusUpdate(appt._id, 'cancelled')}
                      className="btn btn-danger btn-sm"
                    >✗ Cancel</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Today's Schedule */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">📅 Today's Schedule</h3>
            <span style={{ fontSize: 13, color: 'var(--text-3)' }}>
              {format(new Date(), 'MMM dd, yyyy')}
            </span>
          </div>
          {today.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">☀️</div>
              <h3>No appointments today</h3>
              <p>Enjoy your day!</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {today.map(appt => (
                <div key={appt._id} style={{
                  padding: '14px', border: '1px solid var(--border)',
                  borderRadius: 10, display: 'flex', alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{appt.patient?.name}</div>
                    <div style={{ color: 'var(--text-3)', fontSize: 12 }}>{appt.timeSlot} • {appt.type}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <StatusBadge status={appt.status} />
                    {appt.status === 'confirmed' && (
                      <Link to={`/video/${appt._id}`} className="btn btn-primary btn-sm">Join</Link>
                    )}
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
          <Link to="/doctor/appointments" className="btn btn-primary">📅 Manage Appointments</Link>
          <Link to="/doctor/prescriptions" className="btn btn-secondary">📋 Write Prescription</Link>
          <Link to="/pharmacy" className="btn btn-outline">💊 Pharmacy</Link>
          <Link to="/blood-bank" className="btn btn-ghost">🩸 Blood Bank</Link>
        </div>
      </div>
    </DashboardLayout>
  );
}
