// ============================================================
// src/components/shared/ErrorBoundary.js
// Catches runtime React errors and shows a friendly fallback
// ============================================================

import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, info: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info);
    this.setState({ info });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, info: null });
    window.location.href = '/';
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--bg)', flexDirection: 'column', gap: 20, padding: 40, textAlign: 'center',
        fontFamily: 'Outfit, sans-serif'
      }}>
        <div style={{ fontSize: 72 }}>🏥</div>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--text)' }}>Something went wrong</h1>
        <p style={{ color: 'var(--text-3)', fontSize: 16, maxWidth: 480 }}>
          An unexpected error occurred. Please try refreshing the page or going back to the dashboard.
        </p>

        {process.env.NODE_ENV === 'development' && this.state.error && (
          <details style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 10, padding: 16, maxWidth: 600, textAlign: 'left', width: '100%' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600, color: '#991b1b', marginBottom: 8 }}>
              Error Details (development only)
            </summary>
            <pre style={{ fontSize: 12, color: '#7f1d1d', overflow: 'auto', whiteSpace: 'pre-wrap' }}>
              {this.state.error.toString()}
              {this.state.info?.componentStack}
            </pre>
          </details>
        )}

        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={this.handleReset}
            style={{ padding: '12px 28px', background: '#0a84ff', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontFamily: 'Outfit,sans-serif', fontWeight: 700, fontSize: 15 }}>
            🏠 Go to Home
          </button>
          <button onClick={() => window.location.reload()}
            style={{ padding: '12px 28px', background: 'var(--surface)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 10, cursor: 'pointer', fontFamily: 'Outfit,sans-serif', fontWeight: 600, fontSize: 15 }}>
            🔄 Reload Page
          </button>
        </div>
      </div>
    );
  }
}
