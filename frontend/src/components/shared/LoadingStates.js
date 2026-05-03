// ============================================================
// src/components/shared/LoadingStates.js
// Reusable loading spinner and skeleton placeholders
// ============================================================

import React from 'react';

// Full-page spinner
export function PageSpinner({ message = 'Loading…' }) {
  return (
    <div className="loading-spinner" style={{ minHeight: '60vh' }}>
      <div className="spinner" />
      <span style={{ color: 'var(--text-3)', fontSize: 14 }}>{message}</span>
    </div>
  );
}

// Inline spinner (button / small area)
export function InlineSpinner({ size = 18 }) {
  return (
    <div style={{
      width: size, height: size,
      border: `2px solid rgba(255,255,255,0.3)`,
      borderTopColor: 'white',
      borderRadius: '50%',
      animation: 'spin 0.7s linear infinite',
      display: 'inline-block',
      flexShrink: 0
    }} />
  );
}

// Skeleton card placeholder
export function SkeletonCard({ rows = 3, height = 120 }) {
  return (
    <div className="card" style={{ padding: 20 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} style={{
          height: i === 0 ? 20 : 14,
          width: i === 0 ? '60%' : i % 2 === 0 ? '80%' : '45%',
          background: 'var(--border)',
          borderRadius: 6,
          marginBottom: i < rows - 1 ? 12 : 0,
          animation: 'pulse 1.5s ease-in-out infinite'
        }} />
      ))}
      <style>{`
        @keyframes spin   { to { transform: rotate(360deg); } }
        @keyframes pulse  { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>
    </div>
  );
}

// Grid of skeleton cards
export function SkeletonGrid({ count = 4, rows = 3 }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} rows={rows} />
      ))}
    </div>
  );
}

// Table skeleton
export function SkeletonTable({ cols = 5, rows = 5 }) {
  return (
    <div className="card">
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'var(--surface-2)' }}>
              {Array.from({ length: cols }).map((_, i) => (
                <th key={i} style={{ padding: '12px 16px' }}>
                  <div style={{ height: 12, background: 'var(--border)', borderRadius: 4, width: '70%', animation: 'pulse 1.5s ease-in-out infinite' }} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, row) => (
              <tr key={row}>
                {Array.from({ length: cols }).map((_, col) => (
                  <td key={col} style={{ padding: '14px 16px', borderTop: '1px solid var(--border)' }}>
                    <div style={{
                      height: 12, borderRadius: 4,
                      width: `${40 + Math.random() * 40}%`,
                      background: 'var(--border)',
                      animation: 'pulse 1.5s ease-in-out infinite',
                      animationDelay: `${(row * cols + col) * 0.05}s`
                    }} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <style>{`@keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }`}</style>
      </div>
    </div>
  );
}

export default PageSpinner;
