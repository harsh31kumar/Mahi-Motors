import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppShell from './components/AppShell';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Invoices from './pages/Invoices';
import Purchases from './pages/Purchases';
import Ledger from './pages/Ledger';
import Reports from './pages/Reports';
import AIInsights from './pages/AIInsights';
import Settings from './pages/Settings';

function Inner() {
  const { user, loading } = useAuth();

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', background:'#0a0a0b', flexDirection:'column', gap:12 }}>
      <div style={{ width:40, height:40, background:'#e8293a', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800, fontSize:22, color:'#fff' }}>M</div>
      <div style={{ color:'#606070', fontSize:13 }}>Loading Mahi Motors...</div>
    </div>
  );

  if (!user) return <Login />;

  return (
    <AppShell>
      <Routes>
        <Route path="/"          element={<Dashboard />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/invoices"  element={<Invoices />} />
        <Route path="/purchases" element={<Purchases />} />
        <Route path="/ledger"    element={<Ledger />} />
        <Route path="/reports"   element={<Reports />} />
        <Route path="/ai"        element={<AIInsights />} />
        <Route path="/settings"  element={<Settings />} />
        <Route path="*"          element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Inner />
    </AuthProvider>
  );
}