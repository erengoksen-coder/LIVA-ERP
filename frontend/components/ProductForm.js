'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';

export default function ProductForm({ onProductAdded }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [loading, setLoading] = useState(false);

  const API_URL = 'http://localhost:3000/api/products';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !price || !stock) return;

    setLoading(true);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          price: parseFloat(price),
          stock: parseInt(stock, 10),
        }),
      });

      if (res.ok) {
        setName('');
        setPrice('');
        setStock('');
        onProductAdded();
      }
    } catch (err) {
      console.error('Failed to add product', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel animate-fade" style={{ animationDelay: '0.1s' }}>
      <h3 className="section-title">Yeni Üretim Modeli Ekle</h3>
      <form className="product-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Model Adı (SKU)</label>
          <input 
            type="text" 
            placeholder="Örn: Chester Koltuk V2" 
            value={name} 
            onChange={e => setName(e.target.value)} 
            required 
          />
        </div>
        <div className="form-group">
          <label>Liste Fiyatı (₺)</label>
          <input 
            type="number" 
            step="0.01" 
            placeholder="15.000,00" 
            value={price} 
            onChange={e => setPrice(e.target.value)} 
            required 
          />
        </div>
        <div className="form-group">
          <label>Mevcut Stok</label>
          <input 
            type="number" 
            placeholder="0" 
            value={stock} 
            onChange={e => setStock(e.target.value)} 
            required 
          />
        </div>
        <button type="submit" className="btn btn-full" disabled={loading}>
          <Plus size={18} />
          <span>{loading ? 'Ekleniyor...' : 'Modeli Tanımla'}</span>
        </button>
      </form>
    </div>
  );
}
