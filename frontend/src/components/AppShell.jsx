// src/components/AppShell.jsx
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const Icon = ({ name, size = 15 }) => {
  const paths = {
    dashboard: 'M3 3h7v7H3V3zm11 0h7v7h-7V3zm0 11h7v7h-7v-7zM3 14h7v7H3v-7z',
    invoices:  'M9 2H5a2 2 0 00-2 2v16a2 2 0 002 2h14a2 2 0 002-2V9l-7-7zm0 0v7h7M7 13h10M7 17h6',
    purchases: 'M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0',
    inventory: 'M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16zM3.27 6.96L12 12.01l8.73-5.05M12 22.08V12',
    ledger:    'M4 19.5A2.5 2.5 0 016.5 17H20M4 19.5A2.5 2.5 0 016.5 22H20V2H6.5A2.5 2.5 0 004 4.5v15z',
    reports:   'M18 20V10M12 20V4M6 20v-6',
    ai:        'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
    settings:  'M12 15a3 3 0 100-6 3 3 0 000 6zm6.93-2A6.978 6.978 0 0019 12a6.978 6.978 0 00-.07-1L20.88 9.47A2 2 0 0021.42 7l-2-3.46a2 2 0 00-2.73-.73L14.9 4.13A7.01 7.01 0 0012 3c-.92 0-1.8.16-2.64.44l-2.61-1.5a2 2 0 00-2.73.73L2 6.46a2 2 0 00.54 2.47L4.07 10c-.04.33-.07.66-.07 1s.03.67.07 1L2.54 13.53A2 2 0 002 16l2 3.46a2 2 0 002.73.73l1.79-1.04c.84.28 1.72.44 2.64.44.92 0 1.8-.16 2.64-.44l1.79 1.04a2 2 0 002.73-.73L21 16a2 2 0 00-.54-2.47L18.93 13z',
    alert:     'M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01',
    logout:    'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1',
    menu:      'M3 12h18M3 6h18M3 18h18',
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name] || ''} />
    </svg>
  );
};

const NAV = [
  { section: 'Main' },
  { path: '/',          label: 'Dashboard',     icon: 'dashboard' },
  { path: '/invoices',  label: 'Sales Invoices', icon: 'invoices'  },
  { path: '/purchases', label: 'Purchases',      icon: 'purchases' },
  { section: 'Stock' },
  { path: '/inventory', label: 'Inventory',      icon: 'inventory', badge: 'low' },
  { path: '/ledger',    label: 'Ledger',         icon: 'ledger'   },
  { section: 'Analytics' },
  { path: '/reports',   label: 'Reports',        icon: 'reports'  },
  { path: '/ai',        label: 'AI Insights',    icon: 'ai',       badge: 'ai' },
  { section: 'System' },
  { path: '/settings',  label: 'Settings',       icon: 'settings' },
];

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate  = useNavigate();
  const [lowCount, setLowCount] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    axios.get('/inventory/low-stock').then(r => setLowCount(r.data.count)).catch(() => {});
  }, [location.pathname]);

  const pageTitles = {
    '/':          'Dashboard',
    '/invoices':  'Sales Invoices',
    '/purchases': 'Purchase Orders',
    '/inventory': 'Inventory Manager',
    '/ledger':    'General Ledger',
    '/reports':   'Reports & Analytics',
    '/ai':        'AI Business Insights',
    '/settings':  'Settings',
  };

  return (
    <div className="app-shell">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.6)', zIndex:150 }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <nav className={`sidebar ${sidebarOpen ? 'open' : ''}`} style={{ zIndex: 160 }}>
        <div className="sidebar-logo">
          <div className="logo-mark">M</div>
          <div className="logo-text">
            <div className="logo-name">MAHI <span>MOTORS</span></div>
            <div className="logo-sub">Auto Parts ERP</div>
          </div>
        </div>

        <div className="sidebar-nav">
          {NAV.map((item, i) => {
            if (item.section) return (
              <div key={i} className="nav-section-label">{item.section}</div>
            );
            const active = item.path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.path);
            return (
              <div
                key={item.path}
                className={`nav-item ${active ? 'active' : ''}`}
                onClick={() => { navigate(item.path); setSidebarOpen(false); }}
              >
                <Icon name={item.icon} />
                {item.label}
                {item.badge === 'low' && lowCount > 0 && (
                  <span className="nav-badge">{lowCount}</span>
                )}
                {item.badge === 'ai' && (
                  <span className="nav-badge purple">AI</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">{user?.name?.[0] || 'U'}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="user-name" style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                {user?.name}
              </div>
              <div className="user-role">{user?.role}</div>
            </div>
            <button
              className="btn btn-ghost btn-xs btn-icon"
              onClick={logout}
              title="Logout"
              style={{ flexShrink: 0 }}
            >
              <Icon name="logout" />
            </button>
          </div>
        </div>
      </nav>

      {/* Main content */}
      <div className="main-area">
        {/* Topbar */}
        <div className="topbar">
          <button
            className="btn btn-ghost btn-icon"
            style={{ display:'none' }}  /* shown by CSS on mobile */
            id="menu-btn"
            onClick={() => setSidebarOpen(v => !v)}
          >
            <Icon name="menu" size={18} />
          </button>
          <div className="topbar-title">{pageTitles[location.pathname] || 'Mahi Motors'}</div>
          <div className="topbar-actions">
            {lowCount > 0 && (
              <div
                className="alert alert-amber"
                style={{ padding:'5px 10px', fontSize:12, cursor:'pointer' }}
                onClick={() => navigate('/inventory?status=low')}
              >
                <Icon name="alert" size={13} /> {lowCount} low stock
              </div>
            )}
            <div className="logo-mark" style={{ width:32, height:32, fontSize:16 }}>M</div>
          </div>
        </div>

        {/* Page content */}
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}
