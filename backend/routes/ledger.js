// routes/ledger.js
const express = require('express');
const router  = express.Router();
const Ledger  = require('../models/Ledger');
const { protect } = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  try {
    const { from, to, type, page=1, limit=50 } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (from || to) { filter.date = {}; if (from) filter.date.$gte = new Date(from); if (to) filter.date.$lte = new Date(to); }
    const total = await Ledger.countDocuments(filter);
    const entries = await Ledger.find(filter).sort('-date').skip((page-1)*limit).limit(Number(limit));
    const totals = await Ledger.aggregate([{ $group: { _id: null, totalDebit: { $sum: '$debit' }, totalCredit: { $sum: '$credit' } } }]);
    res.json({ success: true, total, entries, totals: totals[0] || { totalDebit: 0, totalCredit: 0 } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/', protect, async (req, res) => {
  try {
    const entry = await Ledger.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ success: true, entry });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});

module.exports = router;
