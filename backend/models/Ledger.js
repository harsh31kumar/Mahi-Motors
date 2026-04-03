const mongoose = require('mongoose');

const ledgerSchema = new mongoose.Schema({
  date:      { type: Date, default: Date.now },
  type:      { type: String, enum: ['receipt', 'payment', 'journal', 'contra'], required: true },
  party:     { type: String, required: true },
  narration: { type: String, required: true },
  debit:     { type: Number, default: 0 },
  credit:    { type: Number, default: 0 },
  balance:   { type: Number },           // Running balance (computed)
  ref:       { type: String },           // Invoice/PO number
  refModel:  { type: String, enum: ['Invoice', 'Purchase'] },
  refId:     { type: mongoose.Schema.Types.ObjectId },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

ledgerSchema.index({ date: -1 });
ledgerSchema.index({ party: 1 });
ledgerSchema.index({ type: 1 });

module.exports = mongoose.model('Ledger', ledgerSchema);
