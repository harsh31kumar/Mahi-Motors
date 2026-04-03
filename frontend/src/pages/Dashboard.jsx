// src/pages/Dashboard.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);

const fmt = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });

const Icon = ({ n, s=16 }) => {
  const p = {
    dollar:'M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6',
    report:'M18 20V10M12 20V4M6 20v-6',
    inv:'M9 2H5a2 2 0 00-2 2v16a2 2 0 002 2h14a2 2 0 002-2V9l-7-7',
    alert:'M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01',
    box:'M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z',
  };
  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={p[n]}/></svg>;
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [summary, setSummary]     = useState({});
  const [invoices, setInvoices]   = useState([]);
  const [lowStock, setLowStock]   = useState([]);
  const [monthly, setMonthly]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const barRef = useRef(null);
  const doughRef = useRef(null);
  const barChart = useRef(null);
  const doughChart = useRef(null);

  useEffect(() => {
    Promise.all([
      axios.get('/reports/summary'),
      axios.get('/invoices?limit=5'),
      axios.get('/inventory/low-stock'),
      axios.get('/reports/monthly'),
    ]).then(([s, inv, ls, mo]) => {
      setSummary(s.data);
      setInvoices(inv.data.invoices || []);
      setLowStock(ls.data.items || []);
      setMonthly(mo.data.monthly || []);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!monthly.length || !barRef.current) return;
    if (barChart.current) barChart.current.destroy();
    const sorted = [...monthly].reverse();
    const labels = sorted.map(m => {
      const months = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      return `${months[m._id.month]} ${m._id.year}`;
    });
    barChart.current = new Chart(barRef.current, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Revenue',
          data: sorted.map(m => m.revenue),
          backgroundColor: 'rgba(232,41,58,0.7)',
          borderRadius: 4,
          borderSkipped: false,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: '#606070', font: { size: 10 } }, grid: { color: 'rgba(46,46,58,.4)' } },
          y: { ticks: { color: '#606070', callback: v => '₹' + (v/1000).toFixed(0) + 'k' }, grid: { color: 'rgba(46,46,58,.4)' } },
        },
      },
    });
    return () => { if (barChart.current) barChart.current.destroy(); };
  }, [monthly]);

  useEffect(() => {
    if (!doughRef.current) return;
    if (doughChart.current) doughChart.current.destroy();
    doughChart.current = new Chart(doughRef.current, {
      type: 'doughnut',
      data: {
        labels: ['Brakes', 'Lubricants', 'Filters', 'Ignition', 'Electrical', 'Other'],
        datasets: [{
          data: [28, 22, 18, 14, 10, 8],
          backgroundColor: ['#e8293a','#3b82f6','#f59e0b','#22c55e','#8b5cf6','#6b7280'],
          borderWidth: 0, hoverOffset: 4,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'right', labels: { color: '#a0a0b0', font: { size: 11 }, padding: 10 } } },
      },
    });
    return () => { if (doughChart.current) doughChart.current.destroy(); };
  }, []);

  const stats = [
    { label: 'Total Revenue',     value: fmt(summary.revenue),    color: 'red',   icon: 'dollar', sub: `${summary.invoiceCount || 0} invoices` },
    { label: 'Gross Profit',      value: fmt(summary.profit),     color: 'green', icon: 'report', sub: `${summary.margin || 0}% margin` },
    { label: 'Stock Value (Cost)',value: fmt(summary.stockValue),  color: 'blue',  icon: 'box',    sub: `${summary.totalItems || 0} SKUs` },
    { label: 'Low Stock Alerts',  value: summary.lowStock || 0,   color: 'amber', icon: 'alert',  sub: 'Items need reorder' },
  ];

  return (
    <div>
      {loading ? (
        <div style={{ textAlign:'center', padding: 60, color:'var(--text3)' }}>Loading dashboard...</div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid-4" style={{ marginBottom: 16 }}>
            {stats.map(s => (
              <div key={s.label} className={`stat-card ${s.color}`}>
                <div className="stat-label">{s.label}</div>
                <div className={`stat-value ${s.color}`}>{s.value}</div>
                <div className="stat-sub">{s.sub}</div>
                <div className={`stat-icon ${s.color}`}><Icon n={s.icon} s={15} /></div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid-2" style={{ marginBottom: 16 }}>
            <div className="card">
              <div className="card-header">
                <span className="card-title">Monthly Revenue</span>
                <span className="badge badge-green">Live</span>
              </div>
              <div style={{ height: 200 }}><canvas ref={barRef} /></div>
            </div>
            <div className="card">
              <div className="card-header"><span className="card-title">Sales by Category</span></div>
              <div style={{ height: 200 }}><canvas ref={doughRef} /></div>
            </div>
          </div>

          {/* Tables */}
          <div className="grid-2">
            {/* Recent invoices */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">Recent Invoices</span>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/invoices')}>View All →</button>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Invoice</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead>
                  <tbody>
                    {invoices.length === 0 ? (
                      <tr><td colSpan={4} style={{ textAlign:'center', color:'var(--text3)', padding:20 }}>No invoices yet</td></tr>
                    ) : invoices.map(inv => (
                      <tr key={inv._id}>
                        <td className="td-mono text-blue">{inv.invoiceNo}</td>
                        <td>{inv.customer?.name}</td>
                        <td className="fw-600">{fmt(inv.grandTotal)}</td>
                        <td>
                          <span className={`badge badge-${inv.payment?.status === 'paid' ? 'green' : 'amber'}`}>
                            {inv.payment?.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Low stock */}
            <div className="card">
              <div className="card-header">
                <span className="card-title">⚠ Low Stock Alerts</span>
                <span className="badge badge-red">{lowStock.length}</span>
              </div>
              {lowStock.length === 0 ? (
                <div className="empty-state"><p>All stock levels OK ✓</p></div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {lowStock.slice(0, 6).map(item => (
                    <div key={item._id} style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '8px 10px',
                      background: 'rgba(232,41,58,.05)',
                      border: '1px solid rgba(232,41,58,.15)',
                      borderRadius: 6,
                    }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{item.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text3)' }}>{item.sku}</div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: item.qty === 0 ? 'var(--red3)' : 'var(--amber)' }}>{item.qty} left</div>
                        <div style={{ fontSize: 11, color: 'var(--text3)' }}>Min: {item.minQty}</div>
                      </div>
                      <div className="progress-bar" style={{ width: 48, flexShrink: 0 }}>
                        <div className="progress-fill" style={{
                          width: `${Math.min(100, (item.qty / item.minQty) * 100)}%`,
                          background: item.qty < item.minQty / 2 ? 'var(--red)' : 'var(--amber)',
                        }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
