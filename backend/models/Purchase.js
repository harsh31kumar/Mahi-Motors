const mongoose = require('mongoose');

const poItemSchema = new mongoose.Schema({
  inventory: { type: mongoose.Schema.Types.ObjectId, ref: 'Inventory' },
  name:      { type: String, required: true },
  sku:       { type: String },
  qty:       { type: Number, required: true, min: 1 },
  unit:      { type: String, default: 'Pcs' },
  cost:      { type: Number, required: true },
  gst:       { type: Number, default: 18 },
  total:     { type: Number },
}, { _id: false });

const purchaseSchema = new mongoose.Schema({
  poNumber:   { type: String, unique: true },
  date:       { type: Date, default: Date.now },
  expectedDate:{ type: Date },

  supplier: {
    name:    { type: String, required: true },
    phone:   { type: String },
    email:   { type: String },
    address: { type: String },
    gstin:   { type: String },
  },

  items: [poItemSchema],

  subTotal:   { type: Number, default: 0 },
  totalGST:   { type: Number, default: 0 },
  grandTotal:  { type: Number, default: 0 },

  status:     { type: String, enum: ['pending', 'ordered', 'received', 'cancelled'], default: 'pending' },
  receivedDate:{ type: Date },

  payment: {
    mode:   { type: String, enum: ['cash', 'upi', 'bank', 'credit', 'cheque'], default: 'bank' },
    status: { type: String, enum: ['paid', 'pending', 'partial'], default: 'pending' },
  },

  notes:      { type: String },
  createdBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

purchaseSchema.pre('save', async function (next) {
  if (!this.poNumber) {
    const year = new Date().getFullYear();
    const count = await this.constructor.countDocuments();
    this.poNumber = `PO-${year}-${String(count + 1).padStart(4, '0')}`;
  }
  this.items.forEach(item => { item.total = item.qty * item.cost; });
  this.subTotal   = this.items.reduce((s, i) => s + i.qty * i.cost, 0);
  this.totalGST   = this.items.reduce((s, i) => s + i.qty * i.cost * i.gst / 100, 0);
  this.grandTotal = this.subTotal + this.totalGST;
  next();
});

module.exports = mongoose.model('Purchase', purchaseSchema);
