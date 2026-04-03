const express   = require('express');
const router    = express.Router();
const Invoice   = require('../models/Invoice');
const Inventory = require('../models/Inventory');
const Ledger    = require('../models/Ledger');
const { protect, adminOnly } = require('../middleware/auth');

// GET /api/invoices
router.get('/', protect, async (req, res) => {
  try {
    const { q, status, from, to, page=1, limit=20 } = req.query;
    const filter = {};
    if (q) filter.$or = [{ invoiceNo: { $regex: q, $options: 'i' } }, { 'customer.name': { $regex: q, $options: 'i' } }];
    if (status) filter['payment.status'] = status;
    if (from || to) filter.date = {};
    if (from) filter.date.$gte = new Date(from);
    if (to)   filter.date.$lte = new Date(to);

    const total = await Invoice.countDocuments(filter);
    const invoices = await Invoice.find(filter)
      .sort('-date')
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate('createdBy', 'name');

    res.json({ success: true, total, invoices });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/invoices/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
    res.json({ success: true, invoice });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/invoices  — create and deduct inventory
router.post('/', protect, async (req, res) => {
  try {
    const body = { ...req.body, createdBy: req.user._id };
    const invoice = await Invoice.create(body);

    // Deduct stock for each line item
    for (const item of invoice.items) {
      if (item.inventory) {
        await Inventory.findByIdAndUpdate(item.inventory, {
          $inc: { qty: -item.qty },
          $push: { movements: { type: 'out', qty: item.qty, reason: 'Sale', ref: invoice.invoiceNo, by: req.user._id } },
        });
      }
    }

    // Create ledger entry
    if (invoice.payment.status === 'paid') {
      await Ledger.create({
        type: 'receipt', party: invoice.customer.name,
        narration: `Payment received for ${invoice.invoiceNo}`,
        credit: invoice.grandTotal, ref: invoice.invoiceNo,
        refModel: 'Invoice', refId: invoice._id, createdBy: req.user._id,
      });
    }

    res.status(201).json({ success: true, invoice });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/invoices/:id/payment  — mark as paid
router.put('/:id/payment', protect, async (req, res) => {
  try {
    const invoice = await Invoice.findByIdAndUpdate(req.params.id,
      { 'payment.status': 'paid', 'payment.paidAmt': req.body.amount || 0 },
      { new: true }
    );
    res.json({ success: true, invoice });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/invoices/:id/pdf  — generate PDF
router.get('/:id/pdf', protect, async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ success: false, message: 'Not found' });

    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ margin: 50, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoiceNo}.pdf"`);
    doc.pipe(res);

    // Header
    doc.fontSize(24).font('Helvetica-Bold').text('MAHI MOTORS', 50, 50);
    doc.fontSize(10).font('Helvetica').fillColor('#666')
       .text('Auto Parts & Service', 50, 78)
       .text('123, Anna Salai, Chennai - 600002', 50, 92)
       .text('GSTIN: 33AAAAA0000A1Z5 | Ph: +91 98765 43210', 50, 106);

    // Invoice info (right side)
    doc.fillColor('#000').fontSize(14).font('Helvetica-Bold')
       .text('TAX INVOICE', 350, 50, { align: 'right' });
    doc.fontSize(10).font('Helvetica')
       .text(`Invoice: ${invoice.invoiceNo}`, 350, 72, { align: 'right' })
       .text(`Date: ${new Date(invoice.date).toLocaleDateString('en-IN')}`, 350, 86, { align: 'right' });

    // Divider
    doc.moveTo(50, 125).lineTo(545, 125).stroke('#e0e0e0');

    // Bill To
    doc.fontSize(10).font('Helvetica-Bold').fillColor('#666').text('BILL TO:', 50, 140);
    doc.fontSize(12).font('Helvetica-Bold').fillColor('#000').text(invoice.customer.name, 50, 155);
    if (invoice.customer.address) doc.fontSize(10).font('Helvetica').text(invoice.customer.address, 50, 170);
    if (invoice.customer.gstin)   doc.text(`GSTIN: ${invoice.customer.gstin}`, 50, 185);

    // Items table header
    let y = 220;
    doc.rect(50, y, 495, 22).fill('#1a1a2e');
    doc.fillColor('#fff').fontSize(9).font('Helvetica-Bold')
       .text('#',   55, y+7)
       .text('ITEM NAME',  75, y+7)
       .text('QTY',  310, y+7)
       .text('RATE',  360, y+7)
       .text('GST',  410, y+7)
       .text('AMOUNT', 460, y+7);

    // Items
    y += 22;
    invoice.items.forEach((item, i) => {
      const bg = i % 2 === 0 ? '#f9f9f9' : '#ffffff';
      doc.rect(50, y, 495, 20).fill(bg);
      const taxable = item.qty * item.rate;
      const total   = taxable * (1 + item.gst / 100);
      doc.fillColor('#000').fontSize(9).font('Helvetica')
         .text(i + 1, 55, y + 6)
         .text(item.name, 75, y + 6, { width: 225 })
         .text(item.qty, 310, y + 6)
         .text(`₹${item.rate.toLocaleString('en-IN')}`, 355, y + 6)
         .text(`${item.gst}%`, 410, y + 6)
         .text(`₹${total.toFixed(2)}`, 455, y + 6);
      y += 20;
    });

    // Totals
    y += 10;
    doc.moveTo(350, y).lineTo(545, y).stroke('#e0e0e0'); y += 10;
    [
      ['Sub Total',   `₹${invoice.subTotal.toFixed(2)}`],
      ['GST Total',   `₹${invoice.totalGST.toFixed(2)}`],
      ['GRAND TOTAL', `₹${invoice.grandTotal.toFixed(2)}`],
    ].forEach(([label, val], i) => {
      const bold = i === 2;
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 12 : 10)
         .fillColor(bold ? '#e8293a' : '#000')
         .text(label, 350, y)
         .text(val, 455, y);
      y += bold ? 18 : 15;
    });

    // Footer
    doc.fontSize(9).fillColor('#666').font('Helvetica')
       .text('Thank you for your business!', 50, 750, { align: 'center' })
       .text('This is a computer-generated invoice.', 50, 762, { align: 'center' });

    doc.end();
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/invoices/:id  (admin only)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    await Invoice.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Invoice deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
