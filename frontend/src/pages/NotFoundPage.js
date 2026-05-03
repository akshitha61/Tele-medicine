// ============================================================
// src/pages/NotFoundPage.js
// ============================================================

import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NotFoundPage() {
  const { user } = useAuth();
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', flexDirection: 'column', gap: 16, textAlign: 'center', padding: 20 }}>
      <div style={{ fontSize: 80 }}>🏥</div>
      <h1 style={{ fontSize: 80, fontWeight: 900, color: 'var(--primary)', lineHeight: 1 }}>404</h1>
      <h2 style={{ fontSize: 24, fontWeight: 700 }}>Page Not Found</h2>
      <p style={{ color: 'var(--text-3)', fontSize: 16 }}>The page you're looking for doesn't exist.</p>
      {user ? (
        <Link to={`/${user.role}/dashboard`} className="btn btn-primary btn-lg">Go to Dashboard</Link>
      ) : (
        <Link to="/login" className="btn btn-primary btn-lg">Go to Login</Link>
      )}
    </div>
  );
}
