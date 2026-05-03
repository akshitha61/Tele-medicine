// ============================================================
// routes/pharmacy.js - Online Pharmacy Management
// ============================================================

const express = require('express');
const router = express.Router();
const { Medicine, Order } = require('../models/index');
const { authenticate, authorize } = require('../middleware/auth');

// ════════════════════════════════════════════════════════════
// MEDICINE ROUTES
// ════════════════════════════════════════════════════════════

// ─── GET all medicines ────────────────────────────────────────
router.get('/medicines', async (req, res) => {
  try {
    const { category, search, inStock } = req.query;
    const query = { isActive: true };
    
    if (category) query.category = category;
    if (search) query.name = new RegExp(search, 'i');
    if (inStock === 'true') query.stock = { $gt: 0 };

    const medicines = await Medicine.find(query).sort({ name: 1 });
    res.json({ success: true, count: medicines.length, medicines });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch medicines.' });
  }
});

// ─── GET single medicine ──────────────────────────────────────
router.get('/medicines/:id', async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) return res.status(404).json({ success: false, message: 'Medicine not found.' });
    res.json({ success: true, medicine });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch medicine.' });
  }
});

// ─── POST add medicine (admin only) ──────────────────────────
router.post('/medicines', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { name, genericName, category, manufacturer, price, stock, unit,
            description, requiresPrescription, expiryDate } = req.body;

    if (!name || !category || price === undefined) {
      return res.status(400).json({ success: false, message: 'Name, category, and price are required.' });
    }

    const medicine = await Medicine.create({
      name, genericName, category, manufacturer, price,
      stock: stock || 0, unit, description, requiresPrescription, expiryDate
    });

    res.status(201).json({ success: true, message: 'Medicine added successfully!', medicine });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'Medicine name already exists.' });
    }
    res.status(500).json({ success: false, message: 'Failed to add medicine.' });
  }
});

// ─── PUT update medicine (admin only) ────────────────────────
router.put('/medicines/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const medicine = await Medicine.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!medicine) return res.status(404).json({ success: false, message: 'Medicine not found.' });
    res.json({ success: true, message: 'Medicine updated.', medicine });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update medicine.' });
  }
});

// ─── PATCH update stock (admin only) ─────────────────────────
router.patch('/medicines/:id/stock', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { stock, operation } = req.body; // operation: 'set' | 'add' | 'subtract'
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) return res.status(404).json({ success: false, message: 'Medicine not found.' });

    if (operation === 'add') medicine.stock += stock;
    else if (operation === 'subtract') medicine.stock = Math.max(0, medicine.stock - stock);
    else medicine.stock = stock;

    await medicine.save();
    res.json({ success: true, message: 'Stock updated.', medicine });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update stock.' });
  }
});

// ─── DELETE medicine (admin only) ────────────────────────────
router.delete('/medicines/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const medicine = await Medicine.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!medicine) return res.status(404).json({ success: false, message: 'Medicine not found.' });
    res.json({ success: true, message: 'Medicine removed from store.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete medicine.' });
  }
});

// ════════════════════════════════════════════════════════════
// ORDER ROUTES
// ════════════════════════════════════════════════════════════

// ─── POST place order (patient only) ─────────────────────────
router.post('/orders', authenticate, authorize('patient'), async (req, res) => {
  try {
    const { items, deliveryAddress, paymentMethod, prescriptionId } = req.body;

    if (!items?.length || !deliveryAddress) {
      return res.status(400).json({ success: false, message: 'Items and delivery address are required.' });
    }

    // Validate stock and calculate totals
    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const medicine = await Medicine.findById(item.medicineId);
      if (!medicine) {
        return res.status(404).json({ success: false, message: `Medicine ${item.medicineId} not found.` });
      }
      if (medicine.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${medicine.name}. Available: ${medicine.stock}`
        });
      }

      const subtotal = medicine.price * item.quantity;
      totalAmount += subtotal;
      orderItems.push({
        medicine: medicine._id,
        medicineName: medicine.name,
        quantity: item.quantity,
        price: medicine.price,
        subtotal
      });
    }

    // Deduct stock
    for (const item of items) {
      await Medicine.findByIdAndUpdate(item.medicineId, { $inc: { stock: -item.quantity } });
    }

    const order = await Order.create({
      patient: req.user._id,
      prescription: prescriptionId,
      items: orderItems,
      totalAmount,
      deliveryAddress,
      paymentMethod: paymentMethod || 'cash_on_delivery'
    });

    await order.populate('items.medicine', 'name category');

    res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      order
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to place order.' });
  }
});

// ─── GET my orders (patient) ──────────────────────────────────
router.get('/orders/my', authenticate, authorize('patient'), async (req, res) => {
  try {
    const orders = await Order.find({ patient: req.user._id })
      .populate('items.medicine', 'name category')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch orders.' });
  }
});

// ─── GET all orders (admin) ───────────────────────────────────
router.get('/orders', authenticate, authorize('admin'), async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('patient', 'name email phone')
      .populate('items.medicine', 'name category')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch orders.' });
  }
});

// ─── PUT update order status (admin) ─────────────────────────
router.put('/orders/:id/status', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    res.json({ success: true, message: 'Order status updated.', order });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update order status.' });
  }
});

module.exports = router;
