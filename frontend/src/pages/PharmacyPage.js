// ============================================================
// src/pages/PharmacyPage.js - Online Pharmacy
// ============================================================

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/shared/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { pharmacyAPI } from '../utils/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const CATEGORIES = ['all', 'tablet', 'capsule', 'syrup', 'injection', 'cream', 'drops', 'inhaler', 'other'];

// ─── Medicine Card ─────────────────────────────────────────────
function MedicineCard({ medicine, isAdmin, onEdit, onDelete }) {
  const { addToCart } = useCart();
  const { user } = useAuth();

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Category badge */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <span style={{ fontSize: 11, background: 'var(--primary-light)', color: 'var(--primary)', padding: '3px 10px', borderRadius: 20, fontWeight: 600, textTransform: 'capitalize' }}>
          {medicine.category}
        </span>
        {medicine.requiresPrescription && (
          <span style={{ fontSize: 11, background: '#fef3c7', color: '#92400e', padding: '3px 8px', borderRadius: 20, fontWeight: 600 }}>
            Rx Required
          </span>
        )}
      </div>

      {/* Medicine icon */}
      <div style={{ fontSize: 40, textAlign: 'center', marginBottom: 10 }}>
        {medicine.category === 'tablet' ? '💊' : medicine.category === 'capsule' ? '💉' :
         medicine.category === 'syrup' ? '🍶' : medicine.category === 'cream' ? '🧴' :
         medicine.category === 'inhaler' ? '💨' : '🏥'}
      </div>

      <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 4, textAlign: 'center' }}>{medicine.name}</h3>
      {medicine.genericName && <p style={{ fontSize: 12, color: 'var(--text-3)', textAlign: 'center', marginBottom: 6 }}>({medicine.genericName})</p>}
      {medicine.manufacturer && <p style={{ fontSize: 12, color: 'var(--text-3)', textAlign: 'center', marginBottom: 12 }}>by {medicine.manufacturer}</p>}

      {medicine.description && (
        <p style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 12, flex: 1 }}>{medicine.description}</p>
      )}

      {/* Stock */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--primary)' }}>₹{medicine.price}</div>
          <div style={{ fontSize: 11, color: 'var(--text-3)' }}>per {medicine.unit}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{
            fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 20,
            background: medicine.stock > 20 ? '#d1fae5' : medicine.stock > 0 ? '#fef3c7' : '#fee2e2',
            color: medicine.stock > 20 ? '#065f46' : medicine.stock > 0 ? '#92400e' : '#991b1b'
          }}>
            {medicine.stock > 0 ? `${medicine.stock} in stock` : 'Out of Stock'}
          </div>
        </div>
      </div>

      {/* Actions */}
      {isAdmin ? (
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => onEdit(medicine)} className="btn btn-outline btn-sm" style={{ flex: 1 }}>✏️ Edit</button>
          <button onClick={() => onDelete(medicine._id)} className="btn btn-danger btn-sm" style={{ flex: 1 }}>🗑 Remove</button>
        </div>
      ) : (
        <button
          onClick={() => { addToCart(medicine); toast.success(`${medicine.name} added to cart!`); }}
          disabled={medicine.stock === 0}
          className={`btn btn-full ${medicine.stock > 0 ? 'btn-primary' : 'btn-ghost'}`}
        >
          {medicine.stock > 0 ? '🛒 Add to Cart' : 'Out of Stock'}
        </button>
      )}
    </div>
  );
}

// ─── Cart Sidebar ──────────────────────────────────────────────
function CartSidebar({ onClose, onOrderPlaced }) {
  const { cart, removeFromCart, updateQuantity, clearCart, totalAmount } = useCart();
  const { user } = useAuth();
  const [address, setAddress] = useState(user.address || '');
  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery');
  const [placing, setPlacing] = useState(false);

  const handlePlaceOrder = async () => {
    if (!address.trim()) { toast.error('Please enter delivery address'); return; }
    if (cart.length === 0) { toast.error('Cart is empty'); return; }

    setPlacing(true);
    try {
      await pharmacyAPI.placeOrder({
        items: cart.map(item => ({ medicineId: item._id, quantity: item.quantity })),
        deliveryAddress: address,
        paymentMethod
      });
      clearCart();
      toast.success('Order placed successfully! 🎉');
      onOrderPlaced();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 200 }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)' }} onClick={onClose} />
      <div style={{
        position: 'absolute', top: 0, right: 0, bottom: 0, width: 420,
        background: 'white', boxShadow: '-8px 0 40px rgba(0,0,0,0.15)',
        display: 'flex', flexDirection: 'column', zIndex: 1
      }}>
        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>🛒 Cart ({cart.length})</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        {/* Items */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
          {cart.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🛒</div>
              <h3>Cart is empty</h3>
              <p>Add medicines to continue</p>
            </div>
          ) : (
            <>
              {cart.map(item => (
                <div key={item._id} style={{ display: 'flex', gap: 12, padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 28 }}>
                    {item.category === 'tablet' ? '💊' : item.category === 'syrup' ? '🍶' : '🏥'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</div>
                    <div style={{ color: 'var(--text-3)', fontSize: 12 }}>₹{item.price} / {item.unit}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                      <button onClick={() => updateQuantity(item._id, item.quantity - 1)}
                        style={{ width: 28, height: 28, border: '1px solid var(--border)', borderRadius: 6, cursor: 'pointer', background: 'var(--surface-2)', fontWeight: 700 }}>−</button>
                      <span style={{ fontWeight: 600, minWidth: 24, textAlign: 'center' }}>{item.quantity}</span>
                      <button onClick={() => updateQuantity(item._id, Math.min(item.quantity + 1, item.stock))}
                        style={{ width: 28, height: 28, border: '1px solid var(--border)', borderRadius: 6, cursor: 'pointer', background: 'var(--surface-2)', fontWeight: 700 }}>+</button>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: 'var(--primary)' }}>₹{(item.price * item.quantity).toFixed(0)}</div>
                    <button onClick={() => removeFromCart(item._id)}
                      style={{ border: 'none', background: 'none', color: 'var(--error)', cursor: 'pointer', fontSize: 18, marginTop: 8 }}>🗑</button>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Checkout */}
        {cart.length > 0 && (
          <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border)' }}>
            <div style={{ marginBottom: 12 }}>
              <label className="form-label">Delivery Address *</label>
              <textarea className="form-textarea" value={address} onChange={e => setAddress(e.target.value)}
                placeholder="Enter full delivery address..." style={{ minHeight: 80 }} />
            </div>
            <div style={{ marginBottom: 16 }}>
              <label className="form-label">Payment Method</label>
              <select className="form-select" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                <option value="cash_on_delivery">Cash on Delivery</option>
                <option value="online">Online Payment</option>
              </select>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 17, marginBottom: 14 }}>
              <span>Total</span>
              <span style={{ color: 'var(--primary)' }}>₹{totalAmount.toFixed(0)}</span>
            </div>
            <button onClick={handlePlaceOrder} className="btn btn-primary btn-full btn-lg" disabled={placing}>
              {placing ? '⏳ Placing Order...' : '✓ Place Order'}
            </button>
            <button onClick={clearCart} className="btn btn-ghost btn-full" style={{ marginTop: 8 }}>Clear Cart</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Add/Edit Medicine Modal (Admin) ───────────────────────────
function MedicineModal({ medicine, onClose, onSave }) {
  const [form, setForm] = useState(medicine || {
    name: '', genericName: '', category: 'tablet', manufacturer: '',
    price: '', stock: '', unit: 'strip', description: '', requiresPrescription: false
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (medicine) {
        await pharmacyAPI.updateMedicine(medicine._id, form);
        toast.success('Medicine updated!');
      } else {
        await pharmacyAPI.addMedicine(form);
        toast.success('Medicine added!');
      }
      onSave();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 600 }}>
        <div className="modal-header">
          <h2 className="modal-title">{medicine ? '✏️ Edit Medicine' : '➕ Add Medicine'}</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Medicine Name *</label>
              <input type="text" className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label className="form-label">Generic Name</label>
              <input type="text" className="form-input" value={form.genericName} onChange={e => setForm(f => ({ ...f, genericName: e.target.value }))} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select className="form-select" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                {['tablet','capsule','syrup','injection','cream','drops','inhaler','other'].map(c => (
                  <option key={c} value={c} style={{ textTransform: 'capitalize' }}>{c}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Manufacturer</label>
              <input type="text" className="form-input" value={form.manufacturer} onChange={e => setForm(f => ({ ...f, manufacturer: e.target.value }))} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Price (₹) *</label>
              <input type="number" className="form-input" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} required min="0" />
            </div>
            <div className="form-group">
              <label className="form-label">Stock *</label>
              <input type="number" className="form-input" value={form.stock} onChange={e => setForm(f => ({ ...f, stock: e.target.value }))} required min="0" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Unit</label>
              <input type="text" className="form-input" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} placeholder="strip, bottle, tube..." />
            </div>
            <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 28 }}>
              <input type="checkbox" id="rx" checked={form.requiresPrescription} onChange={e => setForm(f => ({ ...f, requiresPrescription: e.target.checked }))} style={{ width: 18, height: 18 }} />
              <label htmlFor="rx" style={{ fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>Requires Prescription</label>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-textarea" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} style={{ minHeight: 70 }} />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="submit" className="btn btn-primary" disabled={saving} style={{ flex: 1 }}>
              {saving ? '⏳ Saving...' : medicine ? '✓ Update' : '➕ Add Medicine'}
            </button>
            <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Pharmacy Page ────────────────────────────────────────
export default function PharmacyPage() {
  const { user } = useAuth();
  const { totalItems } = useCart();
  const [medicines, setMedicines] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [medicineModal, setMedicineModal] = useState(null); // null | false (new) | medicine obj (edit)
  const [activeTab, setActiveTab] = useState('medicines');
  const isAdmin = user.role === 'admin';

  useEffect(() => { fetchMedicines(); }, [category, search, inStockOnly]);
  useEffect(() => { if (activeTab === 'orders') fetchOrders(); }, [activeTab]);

  const fetchMedicines = async () => {
    setLoading(true);
    try {
      const params = {};
      if (category !== 'all') params.category = category;
      if (search) params.search = search;
      if (inStockOnly) params.inStock = 'true';
      const res = await pharmacyAPI.getMedicines(params);
      setMedicines(res.data.medicines || []);
    } catch { toast.error('Failed to load medicines'); }
    finally { setLoading(false); }
  };

  const fetchOrders = async () => {
    try {
      const res = user.role === 'patient'
        ? await pharmacyAPI.getMyOrders()
        : await pharmacyAPI.getAllOrders();
      setOrders(res.data.orders || []);
    } catch { console.error('Failed to load orders'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this medicine from store?')) return;
    try {
      await pharmacyAPI.deleteMedicine(id);
      toast.success('Medicine removed');
      fetchMedicines();
    } catch { toast.error('Failed to delete'); }
  };

  return (
    <DashboardLayout title="Online Pharmacy 💊" subtitle="Order medicines and track your orders">
      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, background: 'var(--surface)', padding: 4, borderRadius: 12, marginBottom: 24, boxShadow: 'var(--shadow-sm)', width: 'fit-content' }}>
        {['medicines', 'orders'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            padding: '8px 24px', borderRadius: 8, border: 'none',
            background: activeTab === tab ? 'var(--primary)' : 'transparent',
            color: activeTab === tab ? 'white' : 'var(--text-2)',
            fontWeight: 600, fontSize: 13, cursor: 'pointer', textTransform: 'capitalize', transition: 'all 0.2s'
          }}>{tab === 'medicines' ? '💊 Medicines' : '📦 My Orders'}</button>
        ))}
      </div>

      {activeTab === 'medicines' && (
        <>
          {/* Controls */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <input type="text" className="form-input" placeholder="🔍 Search medicines..." value={search}
                onChange={e => setSearch(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
              <select className="form-select" value={category} onChange={e => setCategory(e.target.value)} style={{ minWidth: 150 }}>
                {CATEGORIES.map(c => <option key={c} value={c} style={{ textTransform: 'capitalize' }}>{c === 'all' ? 'All Categories' : c}</option>)}
              </select>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', whiteSpace: 'nowrap', fontSize: 14 }}>
                <input type="checkbox" checked={inStockOnly} onChange={e => setInStockOnly(e.target.checked)} /> In Stock Only
              </label>
              {!isAdmin && (
                <button onClick={() => setCartOpen(true)} className="btn btn-primary" style={{ position: 'relative' }}>
                  🛒 Cart {totalItems > 0 && <span style={{ background: 'white', color: 'var(--primary)', borderRadius: '50%', width: 20, height: 20, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, marginLeft: 6 }}>{totalItems}</span>}
                </button>
              )}
              {isAdmin && (
                <button onClick={() => setMedicineModal(false)} className="btn btn-primary">+ Add Medicine</button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="loading-spinner"><div className="spinner" /></div>
          ) : medicines.length === 0 ? (
            <div className="card"><div className="empty-state"><div className="empty-icon">💊</div><h3>No medicines found</h3><p>Try adjusting your filters</p></div></div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
              {medicines.map(med => (
                <MedicineCard key={med._id} medicine={med} isAdmin={isAdmin}
                  onEdit={setMedicineModal} onDelete={handleDelete} />
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === 'orders' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">📦 {isAdmin ? 'All Orders' : 'My Orders'} ({orders.length})</h3>
            <button onClick={fetchOrders} className="btn btn-ghost btn-sm">🔄 Refresh</button>
          </div>
          {orders.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">📦</div><h3>No orders yet</h3></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {orders.map(order => (
                <div key={order._id} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                    <div>
                      {isAdmin && <div style={{ fontWeight: 700 }}>{order.patient?.name}</div>}
                      <div style={{ fontSize: 13, color: 'var(--text-3)' }}>
                        {order.items?.length} item(s) • {format(new Date(order.createdAt), 'MMM dd, yyyy')}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className={`badge badge-${order.status}`} style={{ textTransform: 'capitalize' }}>{order.status}</span>
                      <span style={{ fontWeight: 700, color: 'var(--primary)' }}>₹{order.totalAmount}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {order.items?.map((item, i) => (
                      <span key={i} style={{ fontSize: 12, background: 'var(--surface-2)', border: '1px solid var(--border)', padding: '3px 10px', borderRadius: 20 }}>
                        {item.medicineName} × {item.quantity}
                      </span>
                    ))}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 8 }}>
                    📍 {order.deliveryAddress} • {order.paymentMethod?.replace('_', ' ')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {cartOpen && <CartSidebar onClose={() => setCartOpen(false)} onOrderPlaced={() => { setActiveTab('orders'); fetchOrders(); }} />}
      {medicineModal !== null && (
        <MedicineModal
          medicine={medicineModal || null}
          onClose={() => setMedicineModal(null)}
          onSave={fetchMedicines}
        />
      )}
    </DashboardLayout>
  );
}
