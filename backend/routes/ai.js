// routes/ai.js
const express   = require('express');
const router    = express.Router();
const Inventory = require('../models/Inventory');
const Invoice   = require('../models/Invoice');
const { protect } = require('../middleware/auth');

// POST /api/ai/insights
router.post('/insights', protect, async (req, res) => {
  try {
    const [lowStock, topItems, inventory] = await Promise.all([
      Inventory.find({ active: true, $expr: { $lte: ['$qty', '$minQty'] } }).select('name sku qty minQty supplier'),
      Invoice.aggregate([
        { $unwind: '$items' },
        { $group: { _id: '$items.name', qty: { $sum: '$items.qty' }, revenue: { $sum: { $multiply: ['$items.qty','$items.rate'] } } } },
        { $sort: { revenue: -1 } },
        { $limit: 8 },
      ]),
      Inventory.aggregate([{ $group: { _id: null, totalItems: { $sum: 1 }, totalValue: { $sum: { $multiply: ['$qty','$cost'] } } } }]),
    ]);

    const context = {
      lowStock: lowStock.map(i => ({ name: i.name, qty: i.qty, minQty: i.minQty, supplier: i.supplier })),
      topSellers: topItems.map(i => ({ name: i._id, unitsSold: i.qty, revenue: i.revenue })),
      summary: inventory[0] || {},
    };

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [{
          role: 'user',
          content: `You are a business advisor for Mahi Motors, an auto parts shop in Chennai, India.
          
Current data:
${JSON.stringify(context, null, 2)}

Give 4 specific, actionable recommendations covering:
1. Urgent restock actions (with quantities)  
2. Pricing or bundling opportunities
3. Supplier or procurement advice
4. One operational efficiency tip

Be concise, practical, use Indian business context (₹, GST). Plain text only, no markdown.`,
        }],
      }),
    });

    const data = await response.json();
    const text = data.content?.[0]?.text || 'AI service unavailable.';
    res.json({ success: true, insights: text, context });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
