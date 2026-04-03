// src/pages/AIInsights.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
export default function AIInsights() {
  const [loading, setLoading]   = useState(false);
  const [result, setResult]     = useState('');
  const [context, setContext]   = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [topItems, setTop]      = useState([]);

  useEffect(()=>{
    axios.get('/inventory/low-stock').then(r=>setLowStock(r.data.items||[]));
    axios.get('/reports/top-items').then(r=>setTop(r.data.top||[]));
  },[]);

  const getInsights = async () => {
    setLoading(true); setResult('');
    try {
      const r = await axios.post('/ai/insights');
      setResult(r.data.insights);
      setContext(r.data.context);
      toast.success('AI insights ready!');
    } catch(err) {
      setResult('AI service unavailable. Please configure ANTHROPIC_API_KEY in backend .env');
      toast.error('AI request failed.');
    }
    setLoading(false);
  };

  return (
    <div>
      <div className="card" style={{ marginBottom:14, background:'linear-gradient(135deg, var(--card) 0%, rgba(139,92,246,.06) 100%)' }}>
        <div style={{ display:'flex',alignItems:'center',gap:14,flexWrap:'wrap' }}>
          <div style={{ width:44,height:44,background:'rgba(139,92,246,.15)',borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',color:'var(--purple)',fontSize:22,flexShrink:0 }}>✦</div>
          <div style={{ flex:1 }}>
            <div style={{ fontFamily:'var(--font-head)',fontSize:18,fontWeight:700 }}>AI Business Advisor</div>
            <div style={{ fontSize:12,color:'var(--text3)' }}>Claude AI · Inventory-aware restock & pricing recommendations</div>
          </div>
          <button className="btn btn-purple" onClick={getInsights} disabled={loading} style={{ marginLeft:'auto' }}>
            {loading ? '⟳ Analyzing…' : '✦ Get AI Insights'}
          </button>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom:14 }}>
        <div className="card">
          <div className="card-header"><span className="card-title">🔴 Urgent Restock</span><span className="badge badge-red">{lowStock.length}</span></div>
          {lowStock.length===0 ? <p style={{ color:'var(--text3)',fontSize:13 }}>All items well-stocked ✓</p>
          : lowStock.map(i=>(
            <div key={i._id} style={{ display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 0',borderBottom:'1px solid var(--border)' }}>
              <div>
                <div style={{ fontSize:13,fontWeight:500 }}>{i.name}</div>
                <div style={{ fontSize:11,color:'var(--text3)' }}>{i.supplier}</div>
              </div>
              <div style={{ textAlign:'right' }}>
                <div style={{ color:'var(--red3)',fontWeight:700 }}>{i.qty} left</div>
                <div style={{ fontSize:11,color:'var(--text3)' }}>Order {i.minQty*3}+</div>
              </div>
            </div>
          ))}
        </div>
        <div className="card">
          <div className="card-header"><span className="card-title">🏆 Top Sellers</span></div>
          {topItems.slice(0,6).map((item,i)=>(
            <div key={i} style={{ display:'flex',justifyContent:'space-between',padding:'7px 0',borderBottom:'1px solid var(--border)' }}>
              <span style={{ fontSize:13 }}><span style={{ color:'var(--text3)',marginRight:8 }}>#{i+1}</span>{item._id}</span>
              <span className="badge badge-green">{item.totalQty} units</span>
            </div>
          ))}
        </div>
      </div>

      {result && (
        <div className="card">
          <div style={{ display:'flex',alignItems:'center',gap:8,marginBottom:14 }}>
            <div style={{ width:8,height:8,background:'var(--purple)',borderRadius:'50%' }}/>
            <span style={{ fontFamily:'var(--font-head)',fontSize:16,fontWeight:700 }}>AI Recommendations</span>
          </div>
          <div style={{ fontSize:13,lineHeight:1.9,color:'var(--text2)',whiteSpace:'pre-wrap' }}>{result}</div>
        </div>
      )}
    </div>
  );
}
