// src/pages/Purchases.jsx
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const fmt = n => '₹' + Number(n||0).toLocaleString('en-IN', { maximumFractionDigits:0 });
const Icon = ({ n, s=14 }) => {
  const p = { plus:'M12 5v14M5 12h14', check:'M20 6L9 17l-5-5', truck:'M1 3h15v13H1zM16 8h4l3 3v5h-7V8zM5.5 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM18.5 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3z' };
  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={p[n]}/></svg>;
};
const BLANK = { supplier:{ name:'', phone:'', email:'', gstin:'' }, date: new Date().toISOString().split('T')[0], items:[{ name:'', qty:1, cost:0, gst:18 }], payment:{ mode:'bank', status:'pending' }, notes:'' };

export default function Purchases() {
  const [pos, setPOs]         = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal]     = useState(false);
  const [form, setForm]       = useState(BLANK);
  const [saving, setSaving]   = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    axios.get('/purchases').then(r => setPOs(r.data.purchases||[])).finally(()=>setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  const addLine = () => setForm(f => ({ ...f, items:[...f.items,{ name:'', qty:1, cost:0, gst:18 }] }));
  const updLine = (i,k,v) => { const items=[...form.items]; items[i]={...items[i],[k]:['qty','cost','gst'].includes(k)?Number(v):v}; setForm(f=>({...f,items})); };
  const remLine = i => setForm(f => ({ ...f, items:f.items.filter((_,j)=>j!==i) }));

  const save = async () => {
    if (!form.supplier.name) return toast.error('Supplier name required.');
    setSaving(true);
    try {
      await axios.post('/purchases', form);
      toast.success('Purchase order created!');
      setModal(false);
      setForm({ ...BLANK });
      load();
    } catch(err) { toast.error(err.response?.data?.message||'Failed.'); }
    setSaving(false);
  };

  const receive = async (id) => {
    await axios.put(`/purchases/${id}/receive`);
    toast.success('PO marked as received. Stock updated!');
    load();
  };

  const total = form.items.reduce((s,i) => s + i.qty*i.cost, 0);

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:14 }}>
        <button className="btn btn-primary" onClick={()=>{ setForm({...BLANK}); setModal(true); }}><Icon n="plus"/>New Purchase Order</button>
      </div>
      <div className="card" style={{ padding:0 }}>
        <div className="table-wrap">
          <table>
            <thead><tr><th>PO Number</th><th>Date</th><th>Supplier</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={7} style={{ textAlign:'center',padding:40,color:'var(--text3)' }}>Loading…</td></tr>
              : pos.length===0 ? <tr><td colSpan={7} style={{ textAlign:'center',padding:40,color:'var(--text3)' }}>No purchase orders</td></tr>
              : pos.map(po=>(
                <tr key={po._id}>
                  <td className="td-mono text-blue">{po.poNumber}</td>
                  <td style={{ fontSize:12,color:'var(--text2)' }}>{new Date(po.date).toLocaleDateString('en-IN')}</td>
                  <td style={{ fontWeight:500 }}>{po.supplier?.name}</td>
                  <td><span className="badge badge-gray">{po.items?.length} items</span></td>
                  <td className="fw-600">{fmt(po.grandTotal)}</td>
                  <td><span className={`badge badge-${po.status==='received'?'green':po.status==='pending'?'amber':'red'}`}>{po.status}</span></td>
                  <td>
                    {po.status==='pending'&&<button className="btn btn-success btn-xs" onClick={()=>receive(po._id)}><Icon n="truck" s={12}/>Receive</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal&&<div className="modal-overlay">
        <div className="modal modal-lg">
          <div className="modal-header"><span className="modal-title">New Purchase Order</span><button className="modal-close" onClick={()=>setModal(false)}>×</button></div>
          <div className="modal-body">
            <div className="form-row cols-3" style={{ marginBottom:14 }}>
              <div className="form-group"><label className="form-label">Supplier Name *</label><input className="form-control" value={form.supplier.name} onChange={e=>setForm(f=>({...f,supplier:{...f.supplier,name:e.target.value}}))} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-control" value={form.supplier.phone} onChange={e=>setForm(f=>({...f,supplier:{...f.supplier,phone:e.target.value}}))} /></div>
              <div className="form-group"><label className="form-label">PO Date</label><input className="form-control" type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))} /></div>
            </div>
            <div style={{ background:'var(--card)',border:'1px solid var(--border)',borderRadius:8,overflow:'hidden',marginBottom:12 }}>
              <table style={{ width:'100%' }}>
                <thead><tr style={{ background:'var(--card2)' }}><th>Item</th><th style={{ width:80 }}>Qty</th><th style={{ width:110 }}>Cost (₹)</th><th style={{ width:80 }}>GST %</th><th style={{ width:100 }}>Total</th><th style={{ width:36 }}></th></tr></thead>
                <tbody>
                  {form.items.map((item,idx)=>(
                    <tr key={idx}>
                      <td><input className="form-control" placeholder="Item name" value={item.name} onChange={e=>updLine(idx,'name',e.target.value)} /></td>
                      <td><input className="form-control" type="number" min={1} value={item.qty} onChange={e=>updLine(idx,'qty',e.target.value)} /></td>
                      <td><input className="form-control" type="number" min={0} value={item.cost} onChange={e=>updLine(idx,'cost',e.target.value)} /></td>
                      <td><select className="form-control" value={item.gst} onChange={e=>updLine(idx,'gst',e.target.value)}>{[0,5,12,18,28].map(g=><option key={g} value={g}>{g}%</option>)}</select></td>
                      <td className="fw-600">{fmt(item.qty*item.cost)}</td>
                      <td><button className="btn btn-danger btn-xs" onClick={()=>remLine(idx)}>×</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ padding:10,borderTop:'1px solid var(--border)' }}><button className="btn btn-ghost btn-sm" onClick={addLine}><Icon n="plus"/>Add Item</button></div>
            </div>
            <div style={{ textAlign:'right', fontFamily:'var(--font-head)', fontSize:20, fontWeight:700, color:'var(--red3)' }}>Total: {fmt(total)}</div>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={save} disabled={saving}><Icon n="check"/>{saving?'Saving…':'Create PO'}</button>
          </div>
        </div>
      </div>}
    </div>
  );
}
