const mongoose = require('mongoose');

const movementSchema = new mongoose.Schema({
  type:     { type: String, enum: ['in', 'out', 'adjustment'], required: true },
  qty:      { type: Number, required: true },
  reason:   { type: String },
  ref:      { type: String }, // Invoice/PO reference
  by:       { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  date:     { type: Date, default: Date.now },
});

const inventorySchema = new mongoose.Schema({
  name:     { type: String, required: true, trim: true },
  sku:      { type: String, required: true, unique: true, uppercase: true, trim: true },
  category: { type: String, required: true, trim: true },
  unit:     { type: String, default: 'Pcs' },
  gst:      { type: Number, default: 18, enum: [0, 5, 12, 18, 28] },

  qty:      { type: Number, default: 0, min: 0 },
  minQty:   { type: Number, default: 5 },     // Low stock threshold

  cost:     { type: Number, required: true, min: 0 }, // Purchase price
  price:    { type: Number, required: true, min: 0 }, // Selling price
  mrp:      { type: Number },

  supplier: { type: String, trim: true },
  supplierCode: { type: String },

  // ── Smart Location Tracking ──────────────────────────────────────────────
  location: {
    room:   { type: String, trim: true },   // e.g. "R2"
    shelf:  { type: String, trim: true },   // e.g. "S45"
    rack:   { type: String, trim: true },   // e.g. "Rack A" (optional)
    bin:    { type: String, trim: true },   // e.g. "Bin 3" (optional)
  },

  barcode:  { type: String },
  notes:    { type: String },
  active:   { type: Boolean, default: true },
  movements:[ movementSchema ],
}, {
  timestamps: true,
  toJSON: { virtuals: true },
});

// Virtual: location string
inventorySchema.virtual('locationStr').get(function () {
  const { room, shelf, rack, bin } = this.location || {};
  return [room, shelf, rack, bin].filter(Boolean).join(' · ');
});

// Virtual: stock value
inventorySchema.virtual('stockValue').get(function () {
  return this.qty * this.cost;
});

// Virtual: isLowStock
inventorySchema.virtual('isLowStock').get(function () {
  return this.qty <= this.minQty;
});

// Indexes for search
inventorySchema.index({ name: 'text', sku: 'text', supplier: 'text' });
inventorySchema.index({ 'location.room': 1, 'location.shelf': 1 });
inventorySchema.index({ category: 1 });
inventorySchema.index({ qty: 1 });

module.exports = mongoose.model('Inventory', inventorySchema);
