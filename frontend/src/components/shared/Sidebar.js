// ============================================================
// src/components/shared/Sidebar.js
// ============================================================

import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import toast from 'react-hot-toast';

const navConfig = {
  patient: [
    { path: '/patient/dashboard', icon: '🏠', label: 'Dashboard' },
    { path: '/patient/appointments', icon: '📅', label: 'My Appointments' },
    { path: '/patient/book-appointment', icon: '➕', label: 'Book Appointment' },
    { path: '/patient/prescriptions', icon: '📋', label: 'Prescriptions' },
    { path: '/pharmacy', icon: '💊', label: 'Pharmacy' },
    { path: '/blood-bank', icon: '🩸', label: 'Blood Bank' },
    { path: '/profile', icon: '👤', label: 'My Profile' }
  ],
  doctor: [
    { path: '/doctor/dashboard', icon: '🏠', label: 'Dashboard' },
    { path: '/doctor/appointments', icon: '📅', label: 'Appointments' },
    { path: '/doctor/prescriptions', icon: '📋', label: 'Prescriptions' },
    { path: '/pharmacy', icon: '💊', label: 'Pharmacy' },
    { path: '/blood-bank', icon: '🩸', label: 'Blood Bank' },
    { path: '/profile', icon: '👤', label: 'My Profile' }
  ],
  admin: [
    { path: '/admin/dashboard', icon: '🏠', label: 'Dashboard' },
    { path: '/pharmacy', icon: '💊', label: 'Pharmacy' },
    { path: '/blood-bank', icon: '🩸', label: 'Blood Bank' },
    { path: '/profile', icon: '👤', label: 'My Profile' }
  ]
};

const roleColors = {
  patient: { bg: '#0a84ff', light: '#e8f4ff', text: '#0066cc' },
  doctor: { bg: '#00c9b1', light: '#e0faf7', text: '#009e8e' },
  admin: { bg: '#8b5cf6', light: '#ede9fe', text: '#6d28d9' }
};

export default function Sidebar({ mobileOpen, onClose }) {
  const { user, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const colors = roleColors[user?.role] || roleColors.patient;
  const navItems = navConfig[user?.role] || [];

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  return (
    <>
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:99 }}
          onClick={onClose}
        />
      )}

      <aside style={{
        position: 'fixed', top: 0, left: 0, bottom: 0,
        width: 'var(--sidebar-width)',
        background: '#0f172a',
        display: 'flex', flexDirection: 'column',
        zIndex: 100,
        transform: mobileOpen ? 'translateX(0)' : undefined,
        transition: 'transform 0.3s ease',
        boxShadow: '4px 0 24px rgba(0,0,0,0.15)'
      }}>
        {/* Logo */}
        <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: `linear-gradient(135deg, ${colors.bg}, ${colors.text})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 20
            }}>🏥</div>
            <div>
              <div style={{ color: 'white', fontWeight: 800, fontSize: 15, lineHeight: 1.2 }}>MediConnect</div>
              <div style={{ color: '#64748b', fontSize: 11, fontWeight: 500 }}>Telemedicine Platform</div>
            </div>
          </div>
        </div>

        {/* User Profile */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 38, height: 38, borderRadius: '50%',
              background: `linear-gradient(135deg, ${colors.bg}, ${colors.text})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', fontSize: 16, fontWeight: 700, flexShrink: 0
            }}>
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ color: 'white', fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name}
              </div>
              <div style={{
                display: 'inline-block', padding: '1px 8px', borderRadius: 10,
                background: colors.bg + '33', color: colors.bg,
                fontSize: 11, fontWeight: 600, textTransform: 'capitalize', marginTop: 2
              }}>
                {user?.role}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1, padding: '12px 12px', overflowY: 'auto' }}>
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 12px', borderRadius: 10, marginBottom: 4,
                color: isActive ? 'white' : '#94a3b8',
                background: isActive ? colors.bg : 'transparent',
                fontWeight: isActive ? 600 : 400, fontSize: 14,
                transition: 'all 0.15s ease', textDecoration: 'none'
              })}
            >
              <span style={{ fontSize: 18, minWidth: 22 }}>{item.icon}</span>
              <span>{item.label}</span>
              {item.path === '/pharmacy' && totalItems > 0 && (
                <span style={{
                  marginLeft: 'auto', background: colors.bg, color: 'white',
                  borderRadius: '50%', width: 20, height: 20,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, fontWeight: 700
                }}>{totalItems}</span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div style={{ padding: '12px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <button
            onClick={handleLogout}
            style={{
              display: 'flex', alignItems: 'center', gap: 12,
              width: '100%', padding: '10px 12px', borderRadius: 10,
              background: 'transparent', border: 'none', color: '#94a3b8',
              cursor: 'pointer', fontSize: 14, fontFamily: 'Outfit, sans-serif',
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#fee2e2'; e.currentTarget.style.color = '#991b1b'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#94a3b8'; }}
          >
            <span style={{ fontSize: 18 }}>🚪</span> Logout
          </button>
        </div>
      </aside>
    </>
  );
}
