// routes/reports.js
const express   = require('express');
const router    = express.Router();
const Invoice   = require('../models/Invoice');
const Purchase  = require('../models/Purchase');
const Inventory = require('../models/Inventory');
const { protect } = require('../middleware/auth');

// GET /api/reports/summary
router.get('/summary', protect, async (req, res) => {
  try {
    const { from, to } = req.query;
    const dateFilter = {};
    if (from) dateFilter.$gte = new Date(from);
    if (to)   dateFilter.$lte = new Date(to);
    const match = Object.keys(dateFilter).length ? { date: dateFilter } : {};

    const [salesAgg, purchaseAgg, inventory] = await Promise.all([
      Invoice.aggregate([{ $match: match }, { $group: { _id: null, revenue: { $sum: '$grandTotal' }, count: { $sum: 1 } } }]),
      Purchase.aggregate([{ $match: { ...match, status: 'received' } }, { $group: { _id: null, cost: { $sum: '$grandTotal' }, count: { $sum: 1 } } }]),
      Inventory.aggregate([{ $match: { active: true } }, { $group: { _id: null, stockValue: { $sum: { $multiply: ['$qty','$cost'] } }, stockMRP: { $sum: { $multiply: ['$qty','$price'] } }, totalItems: { $sum: 1 }, lowStock: { $sum: { $cond: [{ $lte: ['$qty','$minQty'] }, 1, 0] } } } }]),
    ]);

    const revenue  = salesAgg[0]?.revenue || 0;
    const cost     = purchaseAgg[0]?.cost  || 0;
    const profit   = revenue - cost;

    res.json({
      success: true,
      revenue, cost, profit,
      margin: revenue ? ((profit / revenue) * 100).toFixed(2) : 0,
      invoiceCount: salesAgg[0]?.count || 0,
      purchaseCount: purchaseAgg[0]?.count || 0,
      ...inventory[0],
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/reports/monthly
router.get('/monthly', protect, async (req, res) => {
  try {
    const monthly = await Invoice.aggregate([
      { $group: { _id: { year: { $year: '$date' }, month: { $month: '$date' } }, revenue: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 },
    ]);
    res.json({ success: true, monthly });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/reports/top-items
router.get('/top-items', protect, async (req, res) => {
  try {
    const top = await Invoice.aggregate([
      { $unwind: '$items' },
      { $group: { _id: '$items.name', totalQty: { $sum: '$items.qty' }, totalRevenue: { $sum: { $multiply: ['$items.qty', '$items.rate'] } } } },
      { $sort: { totalRevenue: -1 } },
      { $limit: 10 },
    ]);
    res.json({ success: true, top });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
