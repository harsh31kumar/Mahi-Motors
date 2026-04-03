// src/pages/Login.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate   = useNavigate();
  const [form, setForm]   = useState({ username: 'admin', password: 'admin123' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await login(form.username, form.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed.');
    }
    setLoading(false);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--black)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    }}>
      <div style={{ width: '100%', maxWidth: 380 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 56, height: 56,
            background: 'var(--red)', borderRadius: 12,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
            fontFamily: 'var(--font-head)', fontSize: 28, fontWeight: 800, color: '#fff',
          }}>M</div>
          <h1 style={{ fontFamily: 'var(--font-head)', fontSize: 30 }}>
            MAHI <span style={{ color: 'var(--red)' }}>MOTORS</span>
          </h1>
          <p style={{ fontSize: 11, color: 'var(--text3)', letterSpacing: 2, marginTop: 4 }}>
            AUTO PARTS & SERVICE ERP
          </p>
        </div>

        {/* Card */}
        <div className="card" style={{ padding: 24 }}>
          <form onSubmit={handle}>
            <div className="form-group">
              <label className="form-label">Username</label>
              <input
                className="form-control"
                value={form.username}
                onChange={e => setForm({ ...form, username: e.target.value })}
                placeholder="admin or staff"
                autoComplete="username"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                className="form-control"
                type="password"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                placeholder="Enter your password"
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div className="alert alert-red" style={{ marginBottom: 14 }}>
                {error}
              </div>
            )}

            <button
              className="btn btn-primary btn-w-full btn-lg"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In →'}
            </button>
          </form>

          <div style={{
            marginTop: 16, padding: 10,
            background: 'var(--card2)', borderRadius: 6,
            fontSize: 11, color: 'var(--text3)', lineHeight: 1.8,
          }}>
            <strong style={{ color: 'var(--text2)' }}>Demo credentials:</strong><br />
            Admin: <code>admin</code> / <code>admin123</code><br />
            Staff: <code>staff</code> / <code>staff123</code>
          </div>
        </div>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 11, color: 'var(--text3)' }}>
          Mahi Motors ERP v1.0 · Chennai, Tamil Nadu
        </p>
      </div>
    </div>
  );
}
