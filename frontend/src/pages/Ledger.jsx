// src/pages/Ledger.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
const fmt = n => '₹' + Number(n||0).toLocaleString('en-IN', { maximumFractionDigits:0 });
export default function Ledger() {
  const [entries, setEntries] = useState([]);
  const [totals, setTotals]   = useState({ totalDebit:0, totalCredit:0 });
  const [loading, setLoading] = useState(true);
  useEffect(()=>{
    axios.get('/ledger').then(r=>{ setEntries(r.data.entries||[]); setTotals(r.data.totals||{}); }).finally(()=>setLoading(false));
  },[]);
  const net = (totals.totalCredit||0) - (totals.totalDebit||0);
  return (
    <div>
      <div className="grid-3" style={{ marginBottom:16 }}>
        {[['Total Payments (Debit)',fmt(totals.totalDebit),'red'],['Total Receipts (Credit)',fmt(totals.totalCredit),'green'],['Net Balance',fmt(net),'blue']].map(([l,v,c])=>(
          <div key={l} className={`stat-card ${c}`}><div className="stat-label">{l}</div><div className={`stat-value ${c}`}>{v}</div></div>
        ))}
      </div>
      <div className="card" style={{ padding:0 }}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Type</th><th>Party</th><th>Narration</th><th>Debit (₹)</th><th>Credit (₹)</th></tr></thead>
            <tbody>
              {loading?<tr><td colSpan={6} style={{ textAlign:'center',padding:40,color:'var(--text3)' }}>Loading…</td></tr>
              :entries.length===0?<tr><td colSpan={6} style={{ textAlign:'center',padding:40,color:'var(--text3)' }}>No ledger entries</td></tr>
              :entries.map(e=>(
                <tr key={e._id}>
                  <td style={{ fontSize:12,color:'var(--text2)' }}>{new Date(e.date).toLocaleDateString('en-IN')}</td>
                  <td><span className={`badge badge-${e.type==='receipt'?'green':'red'}`}>{e.type}</span></td>
                  <td style={{ fontWeight:500 }}>{e.party}</td>
                  <td style={{ fontSize:12,color:'var(--text2)' }}>{e.narration}</td>
                  <td style={{ color:'var(--red3)',fontWeight:600 }}>{e.debit>0?fmt(e.debit):'—'}</td>
                  <td style={{ color:'var(--green)',fontWeight:600 }}>{e.credit>0?fmt(e.credit):'—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
