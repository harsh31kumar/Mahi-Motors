// src/pages/Inventory.jsx
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const fmt = n => '₹' + Number(n || 0).toLocaleString('en-IN');

const Icon = ({ n, s=14 }) => {
  const p = {
    search:'M11 19a8 8 0 100-16 8 8 0 000 16zm10 2l-4.35-4.35',
    plus:'M12 5v14M5 12h14', edit:'M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z',
    trash:'M3 6h18M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M9 6V4h6v2',
    check:'M20 6L9 17l-5-5', loc:'M12 22s-8-4.5-8-11.8A8 8 0 0112 2a8 8 0 018 8.2c0 7.3-8 11.8-8 11.8zM12 13a3 3 0 100-6 3 3 0 000 6z',
    close:'M18 6L6 18M6 6l12 12',
  };
  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={p[n]}/></svg>;
};

const BLANK = { name:'', sku:'', category:'', unit:'Pcs', gst:18, qty:0, minQty:5, cost:0, price:0, supplier:'', location:{ room:'R1', shelf:'S01', rack:'', bin:'' }, notes:'' };

export default function Inventory() {
  const [items, setItems]       = useState([]);
  const [total, setTotal]       = useState(0);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus]     = useState('');
  const [categories, setCategories] = useState([]);
  const [modal, setModal]       = useState(null); // null | 'add' | 'edit'
  const [form, setForm]         = useState(BLANK);
  const [saving, setSaving]     = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params = {};
    if (search)   params.q        = search;
    if (category) params.category = category;
    if (status)   params.status   = status;
    axios.get('/inventory', { params }).then(r => {
      setItems(r.data.items || []);
      setTotal(r.data.total || 0);
    }).finally(() => setLoading(false));
  }, [search, category, status]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    axios.get('/inventory/categories').then(r => setCategories(r.data.categories || []));
  }, []);

  const openAdd  = () => { setForm({ ...BLANK }); setModal('add'); };
  const openEdit = (item) => {
    setForm({
      ...item,
      location: item.location || { room:'', shelf:'', rack:'', bin:'' },
    });
    setModal('edit');
  };

  const save = async () => {
    if (!form.name || !form.sku) return toast.error('Name and SKU are required.');
    setSaving(true);
    try {
      if (modal === 'edit') {
        await axios.put(`/inventory/${form._id}`, form);
        toast.success('Item updated!');
      } else {
        await axios.post('/inventory', form);
        toast.success('Item added to inventory!');
      }
      setModal(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed.');
    }
    setSaving(false);
  };

  const del = async (id, name) => {
    if (!window.confirm(`Deactivate "${name}"?`)) return;
    await axios.delete(`/inventory/${id}`);
    toast.success('Item removed.');
    load();
  };

  const setLoc = (k, v) => setForm(f => ({ ...f, location: { ...f.location, [k]: v } }));

  const loc = form.location || {};
  const locPreview = [loc.room, loc.shelf, loc.rack, loc.bin].filter(Boolean).join(' · ');

  return (
    <div>
      {/* Filters */}
      <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap', alignItems:'center' }}>
        <div className="search-wrap" style={{ flex:1, minWidth:200 }}>
          <span className="search-icon"><Icon n="search" s={13} /></span>
          <input className="search-input" placeholder="Search name, SKU, price, room, shelf…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="form-control" style={{ width:160 }} value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c}>{c}</option>)}
        </select>
        <select className="form-control" style={{ width:140 }} value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="low">Low Stock</option>
          <option value="out">Out of Stock</option>
          <option value="ok">In Stock</option>
        </select>
        <button className="btn btn-primary" onClick={openAdd}><Icon n="plus" />Add Item</button>
      </div>

      <div style={{ fontSize:12, color:'var(--text3)', marginBottom:10 }}>{total} items found</div>

      {/* Table */}
      <div className="card" style={{ padding:0 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item / SKU</th>
                <th>Category</th>
                <th>Location</th>
                <th>Qty</th>
                <th>Cost</th>
                <th>Selling Price</th>
                <th>Supplier</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} style={{ textAlign:'center', padding:40, color:'var(--text3)' }}>Loading...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign:'center', padding:40, color:'var(--text3)' }}>No items found</td></tr>
              ) : items.map(item => {
                const loc = item.location || {};
                const locStr = [loc.room, loc.shelf, loc.rack, loc.bin].filter(Boolean).join(' · ');
                const isLow = item.qty <= item.minQty;
                const isOut = item.qty === 0;
                return (
                  <tr key={item._id}>
                    <td>
                      <div style={{ fontWeight:600, fontSize:13 }}>{item.name}</div>
                      <div className="td-mono" style={{ fontSize:11, color:'var(--text3)' }}>{item.sku}</div>
                    </td>
                    <td><span className="badge badge-blue">{item.category}</span></td>
                    <td>
                      {locStr ? (
                        <span className="loc-tag"><Icon n="loc" s={10} />{locStr}</span>
                      ) : <span style={{ color:'var(--text3)', fontSize:12 }}>—</span>}
                    </td>
                    <td>
                      <div style={{ fontWeight:700, color: isOut?'var(--red3)':isLow?'var(--amber)':'var(--text)' }}>
                        {item.qty} <span style={{ fontSize:11, color:'var(--text3)', fontWeight:400 }}>{item.unit}</span>
                      </div>
                      <div style={{ fontSize:10, color:'var(--text3)' }}>Min: {item.minQty}</div>
                    </td>
                    <td style={{ color:'var(--text2)' }}>{fmt(item.cost)}</td>
                    <td className="fw-600 text-green">{fmt(item.price)}</td>
                    <td style={{ fontSize:12, color:'var(--text2)' }}>{item.supplier || '—'}</td>
                    <td>
                      {isOut ? <span className="badge badge-red">Out</span>
                        : isLow ? <span className="badge badge-amber">Low</span>
                        : <span className="badge badge-green">OK</span>}
                    </td>
                    <td>
                      <div style={{ display:'flex', gap:4 }}>
                        <button className="btn btn-ghost btn-xs" onClick={() => openEdit(item)}><Icon n="edit" s={12} /></button>
                        <button className="btn btn-danger btn-xs" onClick={() => del(item._id, item.name)}><Icon n="trash" s={12} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal modal-lg">
            <div className="modal-header">
              <span className="modal-title">{modal === 'edit' ? 'Edit Inventory Item' : 'Add New Item'}</span>
              <button className="modal-close" onClick={() => setModal(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row cols-2">
                <div className="form-group">
                  <label className="form-label">Item Name *</label>
                  <input className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">SKU / Code *</label>
                  <input className="form-control" value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} />
                </div>
              </div>
              <div className="form-row cols-3">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input className="form-control" list="cats" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
                  <datalist id="cats">{categories.map(c => <option key={c} value={c} />)}</datalist>
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <select className="form-control" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })}>
                    {['Pcs','Set','Litre','Can','Kg','Mtr','Box','Roll'].map(u => <option key={u}>{u}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">GST %</label>
                  <select className="form-control" value={form.gst} onChange={e => setForm({ ...form, gst: Number(e.target.value) })}>
                    {[0,5,12,18,28].map(g => <option key={g} value={g}>{g}%</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row cols-3">
                <div className="form-group">
                  <label className="form-label">Quantity</label>
                  <input className="form-control" type="number" min={0} value={form.qty} onChange={e => setForm({ ...form, qty: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Min Qty (Alert)</label>
                  <input className="form-control" type="number" min={0} value={form.minQty} onChange={e => setForm({ ...form, minQty: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Supplier</label>
                  <input className="form-control" value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })} />
                </div>
              </div>
              <div className="form-row cols-2">
                <div className="form-group">
                  <label className="form-label">Cost Price (₹)</label>
                  <input className="form-control" type="number" min={0} value={form.cost} onChange={e => setForm({ ...form, cost: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Selling Price (₹)</label>
                  <input className="form-control" type="number" min={0} value={form.price} onChange={e => setForm({ ...form, price: Number(e.target.value) })} />
                </div>
              </div>

              {/* Location tracking */}
              <div className="location-section">
                <div className="location-section-title">
                  <Icon n="loc" s={13} /> Smart Storage Location
                </div>
                <div className="form-row cols-4">
                  <div className="form-group" style={{ marginBottom:0 }}>
                    <label className="form-label">Room No.</label>
                    <input className="form-control" placeholder="e.g. R2" value={loc.room} onChange={e => setLoc('room', e.target.value)} />
                  </div>
                  <div className="form-group" style={{ marginBottom:0 }}>
                    <label className="form-label">Shelf No.</label>
                    <input className="form-control" placeholder="e.g. S45" value={loc.shelf} onChange={e => setLoc('shelf', e.target.value)} />
                  </div>
                  <div className="form-group" style={{ marginBottom:0 }}>
                    <label className="form-label">Rack (optional)</label>
                    <input className="form-control" placeholder="e.g. Rack A" value={loc.rack} onChange={e => setLoc('rack', e.target.value)} />
                  </div>
                  <div className="form-group" style={{ marginBottom:0 }}>
                    <label className="form-label">Bin (optional)</label>
                    <input className="form-control" placeholder="e.g. Bin 3" value={loc.bin} onChange={e => setLoc('bin', e.target.value)} />
                  </div>
                </div>
                {locPreview && (
                  <div style={{ marginTop:10, display:'flex', alignItems:'center', gap:8, fontSize:12, color:'var(--text3)' }}>
                    Location preview:&nbsp;
                    <span className="loc-tag"><Icon n="loc" s={10} />{locPreview}</span>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Notes (optional)</label>
                <textarea className="form-control" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>
                <Icon n="check" />{saving ? 'Saving…' : 'Save Item'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
