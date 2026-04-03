// src/pages/Reports.jsx
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);
const fmt = n => '₹' + Number(n||0).toLocaleString('en-IN', { maximumFractionDigits:0 });
export default function Reports() {
  const [summary, setSummary] = useState({});
  const [topItems, setTop]    = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [loading, setLoading] = useState(true);
  const lineRef = useRef(null);
  const lineChart = useRef(null);

  useEffect(()=>{
    Promise.all([axios.get('/reports/summary'),axios.get('/reports/top-items'),axios.get('/reports/monthly')])
      .then(([s,t,m])=>{ setSummary(s.data); setTop(t.data.top||[]); setMonthly(m.data.monthly||[]); })
      .finally(()=>setLoading(false));
  },[]);

  useEffect(()=>{
    if(!monthly.length||!lineRef.current)return;
    if(lineChart.current)lineChart.current.destroy();
    const sorted=[...monthly].reverse();
    const months=['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const labels=sorted.map(m=>`${months[m._id.month]} ${m._id.year}`);
    lineChart.current=new Chart(lineRef.current,{
      type:'line',
      data:{ labels, datasets:[{ label:'Revenue', data:sorted.map(m=>m.revenue), borderColor:'#e8293a', backgroundColor:'rgba(232,41,58,.08)', tension:0.4, fill:true, pointBackgroundColor:'#e8293a' }] },
      options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ labels:{ color:'#a0a0b0', font:{ size:11 } } } }, scales:{ x:{ ticks:{ color:'#606070' }, grid:{ color:'rgba(46,46,58,.4)' } }, y:{ ticks:{ color:'#606070', callback:v=>'₹'+(v/1000).toFixed(0)+'k' }, grid:{ color:'rgba(46,46,58,.4)' } } } },
    });
    return()=>{ if(lineChart.current)lineChart.current.destroy(); };
  },[monthly]);

  if(loading)return <div style={{ textAlign:'center',padding:60,color:'var(--text3)' }}>Loading reports…</div>;

  const stats=[['Total Revenue',fmt(summary.revenue),'red'],['Total Cost',fmt(summary.cost),'blue'],['Gross Profit',fmt(summary.profit),'green'],['Profit Margin',(summary.margin||0)+'%','amber']];
  const maxRev=topItems[0]?.totalRevenue||1;

  return (
    <div>
      <div className="grid-4" style={{ marginBottom:16 }}>
        {stats.map(([l,v,c])=>(
          <div key={l} className={`stat-card ${c}`}><div className="stat-label">{l}</div><div className={`stat-value ${c}`}>{v}</div></div>
        ))}
      </div>
      <div className="grid-2" style={{ marginBottom:16 }}>
        <div className="card">
          <div className="card-header"><span className="card-title">Revenue Trend</span></div>
          <div style={{ height:220 }}><canvas ref={lineRef}/></div>
        </div>
        <div className="card">
          <div className="card-header"><span className="card-title">Top Selling Items</span></div>
          <div style={{ display:'flex',flexDirection:'column',gap:10 }}>
            {topItems.slice(0,6).map((item,i)=>(
              <div key={i}>
                <div style={{ display:'flex',justifyContent:'space-between',fontSize:12,marginBottom:4 }}>
                  <span style={{ fontWeight:500,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:'60%' }}>{item._id}</span>
                  <span className="fw-600 text-green">{fmt(item.totalRevenue)}</span>
                </div>
                <div className="progress-bar"><div className="progress-fill" style={{ width:`${(item.totalRevenue/maxRev*100).toFixed(0)}%`, background:`hsl(${[0,210,120,30,280,180][i]},65%,55%)` }}/></div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header"><span className="card-title">Stock Summary</span></div>
        <div className="grid-3">
          {[
            ['Stock Value (Cost)',fmt(summary.stockValue),'Current inventory at cost'],
            ['Stock Value (MRP)',fmt(summary.stockMRP),'Current inventory at selling price'],
            ['Unrealized Profit',fmt((summary.stockMRP||0)-(summary.stockValue||0)),'Potential profit if all sold'],
          ].map(([l,v,note])=>(
            <div key={l} style={{ background:'var(--card2)',borderRadius:8,padding:14 }}>
              <div style={{ fontSize:11,color:'var(--text3)',textTransform:'uppercase',letterSpacing:.5,marginBottom:6 }}>{l}</div>
              <div style={{ fontFamily:'var(--font-head)',fontSize:22,fontWeight:700 }}>{v}</div>
              <div style={{ fontSize:11,color:'var(--text3)',marginTop:4 }}>{note}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
