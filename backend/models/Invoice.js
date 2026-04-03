const mongoose = require('mongoose');

const lineItemSchema = new mongoose.Schema({
  inventory: { type: mongoose.Schema.Types.ObjectId, ref: 'Inventory' },
  name:      { type: String, required: true },
  sku:       { type: String },
  qty:       { type: Number, required: true, min: 1 },
  unit:      { type: String, default: 'Pcs' },
  rate:      { type: Number, required: true },   // Selling price per unit
  gst:       { type: Number, default: 18 },      // GST %
  discount:  { type: Number, default: 0 },       // Discount %
  // Computed
  taxableAmt:{ type: Number },
  gstAmt:    { type: Number },
  total:     { type: Number },
}, { _id: false });

// Pre-compute amounts on line items
lineItemSchema.pre('save', function (next) {
  const discounted = this.rate * (1 - this.discount / 100);
  this.taxableAmt  = this.qty * discounted;
  this.gstAmt      = this.taxableAmt * this.gst / 100;
  this.total       = this.taxableAmt + this.gstAmt;
  next();
});

const invoiceSchema = new mongoose.Schema({
  invoiceNo:   { type: String, unique: true },
  date:        { type: Date, default: Date.now },
  dueDate:     { type: Date },

  // Customer
  customer: {
    name:    { type: String, required: true },
    phone:   { type: String },
    email:   { type: String },
    address: { type: String },
    gstin:   { type: String },
  },

  items: [lineItemSchema],

  // Totals (auto-computed)
  subTotal:  { type: Number, default: 0 },
  totalGST:  { type: Number, default: 0 },
  discount:  { type: Number, default: 0 },
  grandTotal:{ type: Number, default: 0 },

  payment: {
    mode:   { type: String, enum: ['cash', 'upi', 'bank', 'credit', 'cheque'], default: 'cash' },
    status: { type: String, enum: ['paid', 'pending', 'partial'], default: 'paid' },
    paidAmt:{ type: Number, default: 0 },
    ref:    { type: String }, // UPI/Bank ref number
  },

  notes:     { type: String },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// Auto-generate invoice number
invoiceSchema.pre('save', async function (next) {
  if (!this.invoiceNo) {
    const year = new Date().getFullYear();
    const count = await this.constructor.countDocuments();
    this.invoiceNo = `INV-${year}-${String(count + 1).padStart(4, '0')}`;
  }

  // Compute totals
  this.subTotal   = this.items.reduce((s, i) => s + (i.qty * i.rate * (1 - (i.discount||0)/100)), 0);
  this.totalGST   = this.items.reduce((s, i) => s + (i.qty * i.rate * (1-(i.discount||0)/100)) * i.gst / 100, 0);
  this.grandTotal = this.subTotal + this.totalGST - this.discount;
  next();
});

invoiceSchema.index({ invoiceNo: 1 });
invoiceSchema.index({ 'customer.name': 'text' });
invoiceSchema.index({ date: -1 });

module.exports = mongoose.model('Invoice', invoiceSchema);
