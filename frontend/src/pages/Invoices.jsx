// src/pages/Invoices.jsx
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const fmt = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const Icon = ({ n, s=14 }) => {
  const p = {
    plus:'M12 5v14M5 12h14', check:'M20 6L9 17l-5-5',
    pdf:'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zM14 2v6h6',
    search:'M11 19a8 8 0 100-16 8 8 0 000 16zm10 2l-4.35-4.35',
    eye:'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 100 6 3 3 0 000-6z',
  };
  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={p[n]}/></svg>;
};

const BLANK_INV = {
  customer: { name:'', phone:'', address:'', gstin:'' },
  date: new Date().toISOString().split('T')[0],
  payment: { mode:'cash', status:'paid' },
  items: [{ name:'', sku:'', qty:1, rate:0, gst:18, discount:0 }],
  notes: '',
};

export default function Invoices() {
  const [invoices, setInvoices]   = useState([]);
  const [total, setTotal]         = useState(0);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [modal, setModal]         = useState(null);
  const [viewInv, setViewInv]     = useState(null);
  const [form, setForm]           = useState(BLANK_INV);
  const [saving, setSaving]       = useState(false);
  const [invItems, setInvItems]   = useState([]);

  const load = useCallback(() => {
    setLoading(true);
    axios.get('/invoices', { params: search ? { q: search } : {} })
      .then(r => { setInvoices(r.data.invoices || []); setTotal(r.data.total || 0); })
      .finally(() => setLoading(false));
  }, [search]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    axios.get('/inventory?limit=200').then(r => setInvItems(r.data.items || []));
  }, []);

  const addLine = () => setForm(f => ({ ...f, items: [...f.items, { name:'', sku:'', qty:1, rate:0, gst:18, discount:0 }] }));
  const remLine = idx => setForm(f => ({ ...f, items: f.items.filter((_,i) => i !== idx) }));
  const updLine = (idx, field, val) => {
    const items = [...form.items];
    items[idx] = { ...items[idx], [field]: ['qty','rate','gst','discount'].includes(field) ? Number(val) : val };
    // Auto-fill from inventory
    if (field === 'name') {
      const found = invItems.find(i => i.name === val);
      if (found) { items[idx].rate = found.price; items[idx].sku = found.sku; items[idx].gst = found.gst; }
    }
    setForm(f => ({ ...f, items }));
  };

  const calcTotals = (items) => {
    const subTotal  = items.reduce((s, i) => s + i.qty * i.rate * (1 - (i.discount||0)/100), 0);
    const totalGST  = items.reduce((s, i) => s + i.qty * i.rate * (1 - (i.discount||0)/100) * i.gst / 100, 0);
    return { subTotal, totalGST, grandTotal: subTotal + totalGST };
  };

  const save = async () => {
    if (!form.customer.name) return toast.error('Customer name is required.');
    if (form.items.every(i => !i.name)) return toast.error('Add at least one item.');
    setSaving(true);
    try {
      // Attach inventory IDs
      const items = form.items.filter(i => i.name).map(i => {
        const found = invItems.find(inv => inv.name === i.name);
        return { ...i, inventory: found?._id };
      });
      await axios.post('/invoices', { ...form, items });
      toast.success('Invoice created!');
      setModal(null);
      setForm({ ...BLANK_INV });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create invoice.');
    }
    setSaving(false);
  };

  const downloadPDF = async (id, no) => {
    try {
      const res = await axios.get(`/invoices/${id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a'); a.href = url; a.download = `${no}.pdf`; a.click();
      window.URL.revokeObjectURL(url);
      toast.success('PDF downloaded!');
    } catch { toast.error('PDF generation failed.'); }
  };

  const { subTotal, totalGST, grandTotal } = calcTotals(form.items);

  return (
    <div>
      <div style={{ display:'flex', gap:8, marginBottom:14, alignItems:'center' }}>
        <div className="search-wrap" style={{ flex:1 }}>
          <span className="search-icon"><Icon n="search" s={13} /></span>
          <input className="search-input" placeholder="Search invoice no. or customer…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={() => { setForm({ ...BLANK_INV }); setModal('new'); }}>
          <Icon n="plus" />New Invoice
        </button>
      </div>

      <div className="card" style={{ padding:0 }}>
        <div className="table-wrap">
          <table>
            <thead><tr>
              <th>Invoice No.</th><th>Date</th><th>Customer</th><th>Items</th>
              <th>Sub Total</th><th>GST</th><th>Total</th><th>Payment</th><th>Status</th><th></th>
            </tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={10} style={{ textAlign:'center', padding:40, color:'var(--text3)' }}>Loading…</td></tr>
              ) : invoices.length === 0 ? (
                <tr><td colSpan={10} style={{ textAlign:'center', padding:40, color:'var(--text3)' }}>No invoices found</td></tr>
              ) : invoices.map(inv => (
                <tr key={inv._id}>
                  <td className="td-mono text-blue" style={{ cursor:'pointer' }} onClick={() => setViewInv(inv)}>{inv.invoiceNo}</td>
                  <td style={{ fontSize:12, color:'var(--text2)' }}>{new Date(inv.date).toLocaleDateString('en-IN')}</td>
                  <td style={{ fontWeight:500 }}>{inv.customer?.name}</td>
                  <td><span className="badge badge-gray">{inv.items?.length} items</span></td>
                  <td style={{ color:'var(--text2)' }}>{fmt(inv.subTotal)}</td>
                  <td style={{ color:'var(--text2)' }}>{fmt(inv.totalGST)}</td>
                  <td className="fw-600">{fmt(inv.grandTotal)}</td>
                  <td>
                    <span className={`badge badge-${inv.payment?.mode==='cash'?'green':inv.payment?.mode==='upi'?'blue':inv.payment?.mode==='credit'?'red':'purple'}`}>
                      {inv.payment?.mode?.toUpperCase()}
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge-${inv.payment?.status==='paid'?'green':'amber'}`}>
                      {inv.payment?.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display:'flex', gap:4 }}>
                      <button className="btn btn-ghost btn-xs" onClick={() => setViewInv(inv)}><Icon n="eye" s={12} /></button>
                      <button className="btn btn-ghost btn-xs" onClick={() => downloadPDF(inv._id, inv.invoiceNo)}><Icon n="pdf" s={12} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Invoice Modal */}
      {modal === 'new' && (
        <div className="modal-overlay">
          <div className="modal modal-xl">
            <div className="modal-header">
              <span className="modal-title">New GST Invoice</span>
              <button className="modal-close" onClick={() => setModal(null)}>×</button>
            </div>
            <div className="modal-body">
              {/* Customer */}
              <div style={{ marginBottom:14 }}>
                <div style={{ fontSize:11, fontWeight:700, letterSpacing:1, textTransform:'uppercase', color:'var(--text3)', marginBottom:8 }}>Customer Details</div>
                <div className="form-row cols-3">
                  <div className="form-group">
                    <label className="form-label">Customer Name *</label>
                    <input className="form-control" value={form.customer.name} onChange={e => setForm(f => ({ ...f, customer: { ...f.customer, name: e.target.value } }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-control" value={form.customer.phone} onChange={e => setForm(f => ({ ...f, customer: { ...f.customer, phone: e.target.value } }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">GSTIN (optional)</label>
                    <input className="form-control" value={form.customer.gstin} onChange={e => setForm(f => ({ ...f, customer: { ...f.customer, gstin: e.target.value } }))} />
                  </div>
                </div>
              </div>

              {/* Meta */}
              <div className="form-row cols-3" style={{ marginBottom:14 }}>
                <div className="form-group">
                  <label className="form-label">Invoice Date</label>
                  <input className="form-control" type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Mode</label>
                  <select className="form-control" value={form.payment.mode} onChange={e => setForm(f => ({ ...f, payment: { ...f.payment, mode: e.target.value } }))}>
                    {['cash','upi','bank','credit','cheque'].map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Status</label>
                  <select className="form-control" value={form.payment.status} onChange={e => setForm(f => ({ ...f, payment: { ...f.payment, status: e.target.value } }))}>
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="partial">Partial</option>
                  </select>
                </div>
              </div>

              {/* Line items */}
              <div style={{ background:'var(--card)', border:'1px solid var(--border)', borderRadius:8, overflow:'hidden', marginBottom:12 }}>
                <table style={{ width:'100%' }}>
                  <thead>
                    <tr style={{ background:'var(--card2)' }}>
                      <th>Item Name</th>
                      <th style={{ width:70 }}>Qty</th>
                      <th style={{ width:110 }}>Rate (₹)</th>
                      <th style={{ width:80 }}>GST %</th>
                      <th style={{ width:80 }}>Disc %</th>
                      <th style={{ width:110 }}>Amount</th>
                      <th style={{ width:36 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.items.map((item, idx) => {
                      const taxable = item.qty * item.rate * (1 - (item.discount||0)/100);
                      const amount  = taxable * (1 + item.gst / 100);
                      return (
                        <tr key={idx}>
                          <td>
                            <input className="form-control" placeholder="Search item…" list="inv-list" value={item.name}
                              onChange={e => updLine(idx, 'name', e.target.value)} />
                          </td>
                          <td><input className="form-control" type="number" min={1} value={item.qty} onChange={e => updLine(idx,'qty',e.target.value)} /></td>
                          <td><input className="form-control" type="number" min={0} value={item.rate} onChange={e => updLine(idx,'rate',e.target.value)} /></td>
                          <td>
                            <select className="form-control" value={item.gst} onChange={e => updLine(idx,'gst',e.target.value)}>
                              {[0,5,12,18,28].map(g => <option key={g} value={g}>{g}%</option>)}
                            </select>
                          </td>
                          <td><input className="form-control" type="number" min={0} max={100} value={item.discount} onChange={e => updLine(idx,'discount',e.target.value)} /></td>
                          <td style={{ fontWeight:600, fontSize:13 }}>{fmt(amount)}</td>
                          <td>
                            <button className="btn btn-danger btn-xs" onClick={() => remLine(idx)}>×</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <datalist id="inv-list">{invItems.map(i => <option key={i._id} value={i.name} />)}</datalist>
                <div style={{ padding:10, borderTop:'1px solid var(--border)' }}>
                  <button className="btn btn-ghost btn-sm" onClick={addLine}><Icon n="plus" />Add Line Item</button>
                </div>
              </div>

              {/* Totals */}
              <div style={{ display:'flex', justifyContent:'flex-end' }}>
                <div style={{ minWidth:240, background:'var(--card2)', border:'1px solid var(--border)', borderRadius:8, padding:14 }}>
                  {[['Sub Total', fmt(subTotal)], ['GST Amount', fmt(totalGST)]].map(([l,v]) => (
                    <div key={l} style={{ display:'flex', justifyContent:'space-between', marginBottom:8, fontSize:13, color:'var(--text2)' }}>
                      <span>{l}</span><span>{v}</span>
                    </div>
                  ))}
                  <div style={{ borderTop:'1px solid var(--border)', paddingTop:10, display:'flex', justifyContent:'space-between', fontFamily:'var(--font-head)', fontSize:20, fontWeight:700, color:'var(--red3)' }}>
                    <span>TOTAL</span><span>{fmt(grandTotal)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>
                <Icon n="check" />{saving ? 'Creating…' : 'Create Invoice'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Invoice Modal */}
      {viewInv && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setViewInv(null)}>
          <div className="modal modal-md">
            <div className="modal-header">
              <span className="modal-title">{viewInv.invoiceNo}</span>
              <button className="modal-close" onClick={() => setViewInv(null)}>×</button>
            </div>
            <div className="modal-body">
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:16, alignItems:'flex-start' }}>
                <div>
                  <div style={{ fontFamily:'var(--font-head)', fontSize:22, fontWeight:800 }}>MAHI <span style={{ color:'var(--red)' }}>MOTORS</span></div>
                  <div style={{ fontSize:11, color:'var(--text3)' }}>GST Tax Invoice</div>
                  <div style={{ fontSize:11, color:'var(--text3)' }}>GSTIN: 33AAAAA0000A1Z5</div>
                </div>
                <div style={{ textAlign:'right', fontSize:12, color:'var(--text2)' }}>
                  <div><strong>Date:</strong> {new Date(viewInv.date).toLocaleDateString('en-IN')}</div>
                  <div><strong>Invoice:</strong> {viewInv.invoiceNo}</div>
                  <div style={{ marginTop:4 }}>
                    <span className={`badge badge-${viewInv.payment?.status==='paid'?'green':'amber'}`}>{viewInv.payment?.status}</span>
                  </div>
                </div>
              </div>
              <div style={{ background:'var(--card)', borderRadius:6, padding:10, marginBottom:12, fontSize:12 }}>
                <div style={{ fontWeight:600, marginBottom:2 }}>Bill To:</div>
                <div style={{ fontSize:14, fontWeight:700 }}>{viewInv.customer?.name}</div>
                {viewInv.customer?.phone   && <div style={{ color:'var(--text2)' }}>Ph: {viewInv.customer.phone}</div>}
                {viewInv.customer?.gstin   && <div style={{ color:'var(--text2)' }}>GSTIN: {viewInv.customer.gstin}</div>}
                {viewInv.customer?.address && <div style={{ color:'var(--text2)' }}>{viewInv.customer.address}</div>}
              </div>
              <table style={{ width:'100%', marginBottom:14 }}>
                <thead><tr><th>#</th><th>Item</th><th>Qty</th><th>Rate</th><th>GST</th><th>Amount</th></tr></thead>
                <tbody>
                  {viewInv.items?.map((item, i) => {
                    const taxable = item.qty * item.rate * (1 - (item.discount||0)/100);
                    const amount  = taxable * (1 + item.gst / 100);
                    return (
                      <tr key={i}>
                        <td style={{ color:'var(--text3)' }}>{i+1}</td>
                        <td style={{ fontWeight:500 }}>{item.name}</td>
                        <td>{item.qty}</td>
                        <td>{fmt(item.rate)}</td>
                        <td>{item.gst}%</td>
                        <td className="fw-600">{fmt(amount)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div style={{ borderTop:'1px solid var(--border)', paddingTop:10, display:'flex', justifyContent:'flex-end' }}>
                <div style={{ minWidth:200, fontSize:13 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}><span className="text-muted">Sub Total</span><span>{fmt(viewInv.subTotal)}</span></div>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}><span className="text-muted">GST</span><span>{fmt(viewInv.totalGST)}</span></div>
                  <div style={{ display:'flex', justifyContent:'space-between', fontFamily:'var(--font-head)', fontSize:20, fontWeight:700, color:'var(--red3)' }}>
                    <span>TOTAL</span><span>{fmt(viewInv.grandTotal)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setViewInv(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => downloadPDF(viewInv._id, viewInv.invoiceNo)}>
                <Icon n="pdf" />Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
