// ============================================================
// src/components/shared/DashboardLayout.js
// ============================================================

import React, { useState } from 'react';
import Sidebar from './Sidebar';

export default function DashboardLayout({ children, title, subtitle }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      {/* Mobile Header */}
      <header style={{
        display: 'none', position: 'fixed', top: 0, left: 0, right: 0,
        height: 'var(--header-height)', background: 'white', zIndex: 50,
        boxShadow: 'var(--shadow-sm)', alignItems: 'center', padding: '0 16px',
        justifyContent: 'space-between'
      }} className="mobile-header">
        <button onClick={() => setMobileOpen(true)} style={{
          border: 'none', background: 'none', fontSize: 22, cursor: 'pointer'
        }}>☰</button>
        <span style={{ fontWeight: 800, fontSize: 16 }}>🏥 MediConnect</span>
        <div />
      </header>

      <main className="main-content">
        {(title || subtitle) && (
          <div className="page-header">
            {title && <h1 className="page-title">{title}</h1>}
            {subtitle && <p className="page-subtitle">{subtitle}</p>}
          </div>
        )}
        {children}
      </main>

      <style>{`
        @media (max-width: 768px) {
          .mobile-header { display: flex !important; }
        }
      `}</style>
    </div>
  );
}
