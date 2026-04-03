// src/pages/Settings.jsx
import React from 'react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
export default function Settings() {
  const { user, isAdmin } = useAuth();
  return (
    <div>
      <div className="grid-2">
        <div className="card">
          <div className="card-title" style={{ marginBottom:16 }}>Shop Profile</div>
          {[['Shop Name','Mahi Motors'],['GSTIN','33AAAAA0000A1Z5'],['Address','123, Anna Salai, Chennai - 600002'],['Phone','+91 98765 43210'],['Email','mahimotors@email.com'],['State Code','33 - Tamil Nadu'],['Bank Account','HDFC Bank - 123456789012'],['IFSC Code','HDFC0001234']].map(([l,v])=>(
            <div key={l} className="form-group">
              <label className="form-label">{l}</label>
              <input className="form-control" defaultValue={v} readOnly={!isAdmin} />
            </div>
          ))}
          {isAdmin && <button className="btn btn-primary" onClick={()=>toast.success('Settings saved!')}>Save Changes</button>}
        </div>
        <div>
          <div className="card" style={{ marginBottom:14 }}>
            <div className="card-title" style={{ marginBottom:14 }}>Your Account</div>
            <div style={{ display:'flex',alignItems:'center',gap:12,marginBottom:14 }}>
              <div style={{ width:48,height:48,background:'var(--red)',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:18,color:'#fff' }}>{user?.name?.[0]}</div>
              <div>
                <div style={{ fontWeight:600,fontSize:15 }}>{user?.name}</div>
                <div style={{ fontSize:12,color:'var(--text3)' }}>{user?.username} · <span className={`badge badge-${user?.role==='admin'?'red':'blue'}`} style={{ fontSize:9 }}>{user?.role}</span></div>
              </div>
            </div>
            <div className="form-group"><label className="form-label">Current Password</label><input className="form-control" type="password" placeholder="Enter current password" /></div>
            <div className="form-group"><label className="form-label">New Password</label><input className="form-control" type="password" placeholder="Enter new password" /></div>
            <button className="btn btn-ghost" onClick={()=>toast.success('Password change feature — connect to API!')}>Update Password</button>
          </div>
          <div className="card" style={{ marginBottom:14 }}>
            <div className="card-title" style={{ marginBottom:14 }}>System Configuration</div>
            {[['Invoice Prefix','INV-2024-'],['Default GST Rate','18%'],['Currency','INR (₹)'],['Low Stock Alert','Below minimum qty'],['Auto Backup','Daily at midnight'],['Financial Year','April – March']].map(([l,v])=>(
              <div key={l} style={{ display:'flex',justifyContent:'space-between',padding:'7px 0',borderBottom:'1px solid var(--border)',fontSize:13 }}>
                <span style={{ color:'var(--text2)' }}>{l}</span><strong>{v}</strong>
              </div>
            ))}
          </div>
          <div className="card">
            <div className="card-title" style={{ marginBottom:14 }}>Data Management</div>
            <div style={{ display:'flex',flexDirection:'column',gap:8 }}>
              <button className="btn btn-ghost" onClick={()=>toast('Backup downloaded!')}>📦 Export Backup (JSON)</button>
              <button className="btn btn-ghost" onClick={()=>toast('Import feature — upload JSON file')}>📂 Import / Restore Data</button>
              {isAdmin&&<button className="btn btn-danger" onClick={()=>toast.error('Disabled in demo mode — destructive action!')}>⚠ Clear All Data</button>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
