/**
 * Mahi Motors — Database Seeder
 * Run with: node utils/seed.js
 * WARNING: Clears existing data before seeding.
 */
require('dotenv').config();
const mongoose  = require('mongoose');
const User      = require('../models/User');
const Inventory = require('../models/Inventory');
const Invoice   = require('../models/Invoice');
const Purchase  = require('../models/Purchase');
const Ledger    = require('../models/Ledger');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB');

  // Clear
  await Promise.all([User.deleteMany(), Inventory.deleteMany(), Invoice.deleteMany(), Purchase.deleteMany(), Ledger.deleteMany()]);
  console.log('🧹 Cleared existing data');

  // Users
  const [admin, staff] = await User.create([
    { name: 'Mahesh Rajan', username: 'admin', email: 'admin@mahimotors.in', password: 'admin123', role: 'admin' },
    { name: 'Priya S',      username: 'staff', email: 'staff@mahimotors.in', password: 'staff123', role: 'staff' },
  ]);
  console.log('👤 Users created');

  // Inventory
  const items = await Inventory.create([
    { name: 'Brake Pad Set - Maruti', sku: 'BP-MRT-001', category: 'Brakes', qty: 45, minQty: 10, cost: 850, price: 1200, supplier: 'AutoParts India', gst: 18, location: { room: 'R1', shelf: 'S12', rack: 'Rack A' }, unit: 'Set' },
    { name: 'Engine Oil 5W-30 (1L)',  sku: 'EO-5W30-001', category: 'Lubricants', qty: 90, minQty: 20, cost: 380, price: 520, supplier: 'Castrol Dist.', gst: 18, location: { room: 'R2', shelf: 'S45', bin: 'Bin 3' }, unit: 'Litre' },
    { name: 'Air Filter - Hyundai i20', sku: 'AF-HND-I20', category: 'Filters', qty: 8, minQty: 10, cost: 450, price: 680, supplier: 'Bosch India', gst: 18, location: { room: 'R1', shelf: 'S08', rack: 'Rack B' }, unit: 'Pcs' },
    { name: 'Spark Plug NGK (Set of 4)', sku: 'SP-NGK-004', category: 'Ignition', qty: 3, minQty: 8, cost: 1200, price: 1800, supplier: 'NGK Direct', gst: 18, location: { room: 'R3', shelf: 'S22' }, unit: 'Set' },
    { name: 'Clutch Plate - Honda City', sku: 'CP-HND-CTY', category: 'Transmission', qty: 12, minQty: 5, cost: 2100, price: 3200, supplier: 'Valeo India', gst: 18, location: { room: 'R2', shelf: 'S31', rack: 'Rack C' }, unit: 'Pcs' },
    { name: 'Radiator Coolant (5L)', sku: 'RC-5L-001', category: 'Lubricants', qty: 25, minQty: 15, cost: 620, price: 890, supplier: 'AutoParts India', gst: 18, location: { room: 'R2', shelf: 'S46', bin: 'Bin 1' }, unit: 'Can' },
    { name: 'Wiper Blade 16"', sku: 'WB-16-001', category: 'Body', qty: 38, minQty: 12, cost: 280, price: 420, supplier: 'Bosch India', gst: 12, location: { room: 'R1', shelf: 'S03' }, unit: 'Pcs' },
    { name: 'Battery 45AH - Exide', sku: 'BT-EXD-45', category: 'Electrical', qty: 6, minQty: 4, cost: 4200, price: 5800, supplier: 'Exide Direct', gst: 28, location: { room: 'R3', shelf: 'S01' }, unit: 'Pcs' },
    { name: 'Timing Belt - Tata Nexon', sku: 'TB-TT-NXN', category: 'Engine', qty: 9, minQty: 4, cost: 1800, price: 2600, supplier: 'Gates India', gst: 18, location: { room: 'R1', shelf: 'S19', rack: 'Rack D' }, unit: 'Pcs' },
    { name: 'Shock Absorber Front - Baleno', sku: 'SA-BAL-001', category: 'Suspension', qty: 14, minQty: 6, cost: 3200, price: 4500, supplier: 'Gabriel India', gst: 18, location: { room: 'R3', shelf: 'S14' }, unit: 'Pcs' },
  ]);
  console.log(`📦 ${items.length} inventory items created`);

  // Invoices
  await Invoice.create([
    {
      date: new Date('2024-01-18'), createdBy: admin._id,
      customer: { name: 'Rajesh Kumar', phone: '9876543210', address: 'T Nagar, Chennai' },
      items: [
        { inventory: items[0]._id, name: items[0].name, sku: items[0].sku, qty: 2, rate: 1200, gst: 18 },
        { inventory: items[1]._id, name: items[1].name, sku: items[1].sku, qty: 3, rate: 520,  gst: 18 },
      ],
      payment: { mode: 'cash', status: 'paid' },
    },
    {
      date: new Date('2024-01-17'), createdBy: staff._id,
      customer: { name: 'Auto Workshop Hub', phone: '9876500001', gstin: '33BBBBB0000B2Z6' },
      items: [
        { inventory: items[2]._id, name: items[2].name, sku: items[2].sku, qty: 5, rate: 680, gst: 18 },
        { inventory: items[3]._id, name: items[3].name, sku: items[3].sku, qty: 3, rate: 1800, gst: 18 },
      ],
      payment: { mode: 'upi', status: 'paid' },
    },
    {
      date: new Date('2024-01-16'), createdBy: staff._id,
      customer: { name: 'Sathish Motors', phone: '9876500002' },
      items: [{ inventory: items[4]._id, name: items[4].name, sku: items[4].sku, qty: 2, rate: 3200, gst: 18 }],
      payment: { mode: 'credit', status: 'pending' },
    },
    {
      date: new Date('2024-01-14'), createdBy: admin._id,
      customer: { name: 'Priya Auto Care', phone: '9876500004' },
      items: [{ inventory: items[5]._id, name: items[5].name, sku: items[5].sku, qty: 6, rate: 890, gst: 18 }],
      payment: { mode: 'upi', status: 'paid' },
    },
  ]);
  console.log('🧾 Invoices created');

  // Purchases
  await Purchase.create([
    {
      date: new Date('2024-01-16'), createdBy: admin._id,
      supplier: { name: 'AutoParts India', phone: '9000001111', email: 'sales@autoparts.in' },
      items: [
        { inventory: items[0]._id, name: items[0].name, qty: 20, cost: 850, gst: 18 },
        { inventory: items[5]._id, name: items[5].name, qty: 15, cost: 620, gst: 18 },
      ],
      status: 'received', payment: { mode: 'bank', status: 'paid' },
    },
    {
      date: new Date('2024-01-15'), createdBy: admin._id,
      supplier: { name: 'Castrol Dist.', phone: '9000002222' },
      items: [{ inventory: items[1]._id, name: items[1].name, qty: 50, cost: 380, gst: 18 }],
      status: 'received', payment: { mode: 'bank', status: 'paid' },
    },
    {
      date: new Date('2024-01-13'), createdBy: staff._id,
      supplier: { name: 'Bosch India', phone: '9000003333' },
      items: [
        { inventory: items[2]._id, name: items[2].name, qty: 15, cost: 450, gst: 18 },
        { inventory: items[6]._id, name: items[6].name, qty: 30, cost: 280, gst: 12 },
      ],
      status: 'pending', payment: { mode: 'credit', status: 'pending' },
    },
  ]);
  console.log('📋 Purchase orders created');

  // Ledger
  await Ledger.create([
    { date: new Date('2024-01-18'), type: 'receipt',  party: 'Rajesh Kumar',    narration: 'Payment for INV-2024-0001', credit: 4716,  debit: 0,     createdBy: admin._id },
    { date: new Date('2024-01-17'), type: 'receipt',  party: 'Auto Workshop Hub',narration: 'Payment for INV-2024-0002', credit: 15340, debit: 0,     createdBy: staff._id },
    { date: new Date('2024-01-16'), type: 'payment',  party: 'AutoParts India',  narration: 'Payment for PO-2024-0001',  credit: 0,     debit: 29300, createdBy: admin._id },
    { date: new Date('2024-01-15'), type: 'payment',  party: 'Castrol Dist.',    narration: 'Payment for PO-2024-0002',  credit: 0,     debit: 19000, createdBy: admin._id },
    { date: new Date('2024-01-14'), type: 'receipt',  party: 'Priya Auto Care',  narration: 'Payment for INV-2024-0004', credit: 6318,  debit: 0,     createdBy: staff._id },
  ]);
  console.log('📒 Ledger entries created');

  console.log('\n✅ Seeding complete!');
  console.log('   Login: admin / admin123');
  console.log('   Login: staff / staff123');
  process.exit(0);
};

seed().catch(err => { console.error('❌ Seed failed:', err); process.exit(1); });
