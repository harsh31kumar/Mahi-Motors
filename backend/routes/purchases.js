// ── routes/purchases.js ───────────────────────────────────────────────────────
const express  = require('express');
const router   = express.Router();
const Purchase = require('../models/Purchase');
const Inventory= require('../models/Inventory');
const Ledger   = require('../models/Ledger');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  try {
    const { status, page=1, limit=20 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    const total = await Purchase.countDocuments(filter);
    const purchases = await Purchase.find(filter).sort('-date').skip((page-1)*limit).limit(Number(limit));
    res.json({ success: true, total, purchases });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/', protect, async (req, res) => {
  try {
    const po = await Purchase.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ success: true, po });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});

// Mark as received — update inventory stock
router.put('/:id/receive', protect, async (req, res) => {
  try {
    const po = await Purchase.findByIdAndUpdate(req.params.id,
      { status: 'received', receivedDate: new Date() }, { new: true }
    );
    // Add stock for each item
    for (const item of po.items) {
      if (item.inventory) {
        await Inventory.findByIdAndUpdate(item.inventory, {
          $inc: { qty: item.qty },
          $push: { movements: { type: 'in', qty: item.qty, reason: 'Purchase', ref: po.poNumber } },
        });
      }
    }
    // Ledger entry
    await Ledger.create({
      type: 'payment', party: po.supplier.name,
      narration: `Payment for ${po.poNumber}`,
      debit: po.grandTotal, ref: po.poNumber,
      refModel: 'Purchase', refId: po._id, createdBy: req.user._id,
    });
    res.json({ success: true, po });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    await Purchase.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
