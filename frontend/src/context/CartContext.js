// ============================================================
// src/context/CartContext.js - Shopping Cart State
// ============================================================

import React, { createContext, useContext, useState } from 'react';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);

  const addToCart = (medicine, quantity = 1) => {
    setCart(prev => {
      const existing = prev.find(item => item._id === medicine._id);
      if (existing) {
        return prev.map(item =>
          item._id === medicine._id
            ? { ...item, quantity: Math.min(item.quantity + quantity, medicine.stock) }
            : item
        );
      }
      return [...prev, { ...medicine, quantity }];
    });
  };

  const removeFromCart = (medicineId) => {
    setCart(prev => prev.filter(item => item._id !== medicineId));
  };

  const updateQuantity = (medicineId, quantity) => {
    if (quantity <= 0) { removeFromCart(medicineId); return; }
    setCart(prev => prev.map(item =>
      item._id === medicineId ? { ...item, quantity } : item
    ));
  };

  const clearCart = () => setCart([]);

  const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, totalAmount, totalItems }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};
