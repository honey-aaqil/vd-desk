/**
 * App — Root component. Handles auth-gated routing.
 */
import { useEffect } from 'react';
import { useAuthStore } from './store';
import LoginPage from './pages/LoginPage/LoginPage';
import Dashboard from './pages/Dashboard/Dashboard';
import ProfilePage from './pages/ProfilePage/ProfilePage';
import VerificationPage from './pages/VerificationPage/VerificationPage';
import ToastManager from './components/Toast/Toast';
import { Routes, Route } from 'react-router-dom';

function AdminOnly({ children }) {
  const { user, isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <LoginPage />;
  if (user?.role !== 'admin') {
    return (
      <div style={{
        minHeight: '60vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '40px 20px',
        fontFamily: 'Inter, sans-serif',
      }}>
        <div style={{ fontSize: '3rem', marginBottom: 12 }}>🔒</div>
        <h1 style={{ fontSize: '1.5rem', margin: '0 0 8px', color: '#1a1a2e' }}>Admin access required</h1>
        <p style={{ color: '#666', fontSize: '0.95rem', margin: 0 }}>
          You are signed in as <strong>{user?.email}</strong>, but this page is restricted to admin accounts.
        </p>
      </div>
    );
  }
  return children;
}

export default function App() {
  const { isAuthenticated, isLoading, checkSession } = useAuthStore();

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  if (isLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--color-bg)',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div className="spinner" style={{ width: 40, height: 40, margin: '0 auto 16px' }} />
          <p style={{ color: 'var(--color-gray-500)', fontSize: '0.9rem' }}>
            Loading VDart Brand Desk...
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route path="/profile/:id" element={<ProfilePage />} />
        <Route path="/verify-changes" element={<AdminOnly><VerificationPage /></AdminOnly>} />
        <Route path="/*" element={isAuthenticated ? <Dashboard /> : <LoginPage />} />
      </Routes>
      <ToastManager />
    </>
  );
}
