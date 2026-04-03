const express  = require('express');
const router   = express.Router();
const Inventory= require('../models/Inventory');
const { protect, adminOnly } = require('../middleware/auth');

// GET /api/inventory  — list with search/filter
router.get('/', protect, async (req, res) => {
  try {
    const { q, category, room, shelf, status, page=1, limit=50 } = req.query;
    const filter = { active: true };

    if (q) {
      filter.$or = [
        { name:     { $regex: q, $options: 'i' } },
        { sku:      { $regex: q, $options: 'i' } },
        { supplier: { $regex: q, $options: 'i' } },
      ];
      // Also search by price if numeric
      if (!isNaN(q)) filter.$or.push({ price: Number(q) }, { cost: Number(q) });
    }
    if (category) filter.category = { $regex: category, $options: 'i' };
    if (room)     filter['location.room']  = { $regex: room, $options: 'i' };
    if (shelf)    filter['location.shelf'] = { $regex: shelf, $options: 'i' };
    if (status === 'low')  filter.$expr = { $lte: ['$qty', '$minQty'] };
    if (status === 'out')  filter.qty = 0;
    if (status === 'ok')   filter.$expr = { $gt: ['$qty', '$minQty'] };

    const total = await Inventory.countDocuments(filter);
    const items = await Inventory.find(filter)
      .sort('name')
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .select('-movements');

    res.json({ success: true, total, page: Number(page), items });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/inventory/low-stock
router.get('/low-stock', protect, async (req, res) => {
  try {
    const items = await Inventory.find({ active: true, $expr: { $lte: ['$qty', '$minQty'] } })
      .sort('qty').select('-movements');
    res.json({ success: true, count: items.length, items });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/inventory/categories
router.get('/categories', protect, async (req, res) => {
  const cats = await Inventory.distinct('category', { active: true });
  res.json({ success: true, categories: cats });
});

// GET /api/inventory/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const item = await Inventory.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    res.json({ success: true, item });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/inventory
router.post('/', protect, async (req, res) => {
  try {
    const item = await Inventory.create(req.body);
    res.status(201).json({ success: true, item });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/inventory/:id
router.put('/:id', protect, async (req, res) => {
  try {
    const item = await Inventory.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    res.json({ success: true, item });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/inventory/:id/movement  — stock adjustment
router.post('/:id/movement', protect, async (req, res) => {
  try {
    const { type, qty, reason, ref } = req.body;
    const item = await Inventory.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });

    if (type === 'in')  item.qty += qty;
    if (type === 'out') {
      if (item.qty < qty) return res.status(400).json({ success: false, message: 'Insufficient stock' });
      item.qty -= qty;
    }
    if (type === 'adjustment') item.qty = qty;

    item.movements.push({ type, qty, reason, ref, by: req.user._id });
    await item.save();
    res.json({ success: true, item });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/inventory/:id  (admin only — soft delete)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    await Inventory.findByIdAndUpdate(req.params.id, { active: false });
    res.json({ success: true, message: 'Item deactivated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
