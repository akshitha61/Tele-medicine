// ============================================================
// src/pages/AdminDashboard.js
// ============================================================

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../components/shared/DashboardLayout';
import { usersAPI, appointmentsAPI, pharmacyAPI, bloodBankAPI } from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function AdminDashboard() {
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [orders, setOrders] = useState([]);
  const [bloodBank, setBloodBank] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      const [statsRes, usersRes, apptRes, ordersRes, bbRes] = await Promise.all([
        usersAPI.getStats(),
        usersAPI.getAll(),
        appointmentsAPI.getAll(),
        pharmacyAPI.getAllOrders(),
        bloodBankAPI.getAll()
      ]);
      setStats(statsRes.data.stats || {});
      setUsers(usersRes.data.users || []);
      setAppointments(apptRes.data.appointments || []);
      setOrders(ordersRes.data.orders || []);
      setBloodBank(bbRes.data.bloodBank || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const toggleUser = async (id) => {
    try {
      const res = await usersAPI.toggleStatus(id);
      setUsers(prev => prev.map(u => u._id === id ? res.data.user : u));
      toast.success(res.data.message);
    } catch { toast.error('Failed to update user status'); }
  };

  const updateOrderStatus = async (id, status) => {
    try {
      await pharmacyAPI.updateOrderStatus(id, status);
      setOrders(prev => prev.map(o => o._id === id ? { ...o, status } : o));
      toast.success('Order status updated');
    } catch { toast.error('Failed to update order'); }
  };

  const updateBloodStock = async (bloodGroup, units) => {
    try {
      await bloodBankAPI.updateStock(bloodGroup, { units: parseInt(units), operation: 'set' });
      const res = await bloodBankAPI.getAll();
      setBloodBank(res.data.bloodBank);
      toast.success('Blood stock updated');
    } catch { toast.error('Failed to update stock'); }
  };

  const tabs = ['overview', 'users', 'appointments', 'orders', 'blood-bank'];

  if (loading) return (
    <DashboardLayout>
      <div className="loading-spinner"><div className="spinner" /></div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout title="Admin Dashboard 👑" subtitle="Manage the entire telemedicine platform">
      {/* Stats */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        {[
          { icon: '🧑', label: 'Total Patients', value: stats.totalPatients || 0, bg: '#dbeafe' },
          { icon: '👨‍⚕️', label: 'Total Doctors', value: stats.totalDoctors || 0, bg: '#d1fae5' },
          { icon: '📅', label: 'Appointments', value: appointments.length, bg: '#ede9fe' },
          { icon: '📦', label: 'Total Orders', value: orders.length, bg: '#fef3c7' },
          { icon: '🩸', label: 'Blood Types', value: bloodBank.length, bg: '#fee2e2' }
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-icon" style={{ background: s.bg }}>{s.icon}</div>
            <div className="stat-info">
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, background: 'var(--surface)', padding: 4, borderRadius: 12, marginBottom: 24, boxShadow: 'var(--shadow-sm)', overflowX: 'auto' }}>
        {tabs.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            padding: '8px 16px', borderRadius: 8, border: 'none',
            background: activeTab === tab ? 'var(--primary)' : 'transparent',
            color: activeTab === tab ? 'white' : 'var(--text-2)',
            fontWeight: 600, fontSize: 13, cursor: 'pointer',
            textTransform: 'capitalize', transition: 'all 0.2s',
            whiteSpace: 'nowrap'
          }}>{tab.replace('-', ' ')}</button>
        ))}
      </div>

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">All Users ({users.length})</h3>
          </div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Name</th><th>Email</th><th>Role</th>
                  <th>Specialization</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id}>
                    <td style={{ fontWeight: 600 }}>{u.name}</td>
                    <td>{u.email}</td>
                    <td><span className={`badge badge-${u.role === 'doctor' ? 'confirmed' : u.role === 'admin' ? 'completed' : 'normal'}`} style={{ textTransform: 'capitalize' }}>{u.role}</span></td>
                    <td>{u.specialization || '—'}</td>
                    <td>
                      <span className={`badge ${u.isActive ? 'badge-confirmed' : 'badge-cancelled'}`}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      {u.role !== 'admin' && (
                        <button onClick={() => toggleUser(u._id)}
                          className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-secondary'}`}>
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Appointments Tab */}
      {activeTab === 'appointments' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">All Appointments ({appointments.length})</h3>
          </div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Patient</th><th>Doctor</th><th>Date</th><th>Time</th><th>Type</th><th>Status</th></tr>
              </thead>
              <tbody>
                {appointments.map(a => (
                  <tr key={a._id}>
                    <td style={{ fontWeight: 600 }}>{a.patient?.name}</td>
                    <td>{a.doctor?.name}</td>
                    <td>{format(new Date(a.date), 'MMM dd, yyyy')}</td>
                    <td>{a.timeSlot}</td>
                    <td style={{ textTransform: 'capitalize' }}>{a.type}</td>
                    <td><span className={`badge badge-${a.status}`} style={{ textTransform: 'capitalize' }}>{a.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Orders Tab */}
      {activeTab === 'orders' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">All Orders ({orders.length})</h3>
          </div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Patient</th><th>Items</th><th>Total</th><th>Status</th><th>Date</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o._id}>
                    <td style={{ fontWeight: 600 }}>{o.patient?.name}</td>
                    <td>{o.items?.length} item(s)</td>
                    <td>₹{o.totalAmount}</td>
                    <td><span className={`badge badge-${o.status}`} style={{ textTransform: 'capitalize' }}>{o.status}</span></td>
                    <td>{format(new Date(o.createdAt), 'MMM dd')}</td>
                    <td>
                      <select
                        value={o.status}
                        onChange={e => updateOrderStatus(o._id, e.target.value)}
                        className="form-select" style={{ padding: '4px 8px', fontSize: 12, width: 'auto' }}
                      >
                        {['pending','confirmed','processing','shipped','delivered','cancelled'].map(s => (
                          <option key={s} value={s} style={{ textTransform: 'capitalize' }}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Blood Bank Tab */}
      {activeTab === 'blood-bank' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Blood Bank Management</h3>
            <Link to="/blood-bank" className="btn btn-primary btn-sm">Full View</Link>
          </div>
          <div className="grid-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
            {bloodBank.map(bb => (
              <BloodGroupCard key={bb._id} bb={bb} onUpdate={updateBloodStock} />
            ))}
          </div>
        </div>
      )}

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid-2" style={{ gap: 24 }}>
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 16 }}>Recent Appointments</h3>
            {appointments.slice(0, 5).map(a => (
              <div key={a._id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{a.patient?.name}</div>
                  <div style={{ color: 'var(--text-3)', fontSize: 12 }}>with Dr. {a.doctor?.name}</div>
                </div>
                <span className={`badge badge-${a.status}`} style={{ textTransform: 'capitalize', height: 'fit-content' }}>{a.status}</span>
              </div>
            ))}
          </div>
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 16 }}>Blood Bank Status</h3>
            {bloodBank.map(bb => (
              <div key={bb._id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: 16, color: '#e53e3e' }}>{bb.bloodGroup}</span>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontWeight: 600 }}>{bb.availableUnits} units</span>
                  <span className={`badge ${bb.availableUnits > 10 ? 'badge-confirmed' : bb.availableUnits > 0 ? 'badge-pending' : 'badge-cancelled'}`} style={{ marginLeft: 8 }}>
                    {bb.availableUnits > 10 ? 'Adequate' : bb.availableUnits > 0 ? 'Low' : 'Critical'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

function BloodGroupCard({ bb, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [units, setUnits] = useState(bb.availableUnits);

  const handleSave = () => {
    onUpdate(bb.bloodGroup, units);
    setEditing(false);
  };

  return (
    <div style={{
      padding: 20, border: '2px solid var(--border)', borderRadius: 12,
      textAlign: 'center', background: 'var(--surface-2)'
    }}>
      <div style={{ fontSize: 32, fontWeight: 800, color: '#e53e3e', marginBottom: 4 }}>{bb.bloodGroup}</div>
      {editing ? (
        <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
          <input type="number" value={units} onChange={e => setUnits(e.target.value)}
            className="form-input" style={{ padding: '4px 8px', textAlign: 'center' }} min="0" />
          <button onClick={handleSave} className="btn btn-primary btn-sm" style={{ padding: '4px 10px' }}>✓</button>
          <button onClick={() => setEditing(false)} className="btn btn-ghost btn-sm" style={{ padding: '4px 10px' }}>✗</button>
        </div>
      ) : (
        <>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{bb.availableUnits}</div>
          <div style={{ fontSize: 12, color: 'var(--text-3)' }}>units available</div>
          <button onClick={() => setEditing(true)} className="btn btn-outline btn-sm" style={{ marginTop: 10 }}>Edit</button>
        </>
      )}
    </div>
  );
}
