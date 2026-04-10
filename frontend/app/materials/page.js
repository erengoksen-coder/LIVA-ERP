'use client';

import { useState, useEffect } from 'react';
import { Package, Plus, Ruler, Hash, Boxes } from 'lucide-react';

export default function MaterialsPage() {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Form State
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('Metre');
  const [stock, setStock] = useState('');

  const API_URL = 'http://localhost:3000/api/materials';

  useEffect(() => {
    fetchMaterials();
  }, []);

  const fetchMaterials = async () => {
    try {
      const res = await fetch(API_URL);
      const json = await res.json();
      if (json.data) {
        setMaterials(json.data);
      }
    } catch (err) {
      console.error('Failed to fetch materials', err);
    } finally {
      setLoading(false);
    }
  };

  const addMaterial = async (e) => {
    e.preventDefault();
    if (!name || !unit || !stock) return;

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          unit,
          stock_quantity: parseFloat(stock),
        }),
      });

      if (res.ok) {
        setName('');
        setStock('');
        fetchMaterials();
      }
    } catch (err) {
      console.error('Failed to add material', err);
    }
  };

  return (
    <div className="animate-fade">
      <div className="page-header">
        <h1>Stok / Malzeme Yönetimi</h1>
        <p className="subtitle">Hammadde envanteri ve sarfiyat takibi.</p>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card glass-panel">
          <div className="kpi-icon icon-blue"><Package size={24} /></div>
          <div className="kpi-info">
            <h3>Toplam Malzeme</h3>
            <p className="kpi-value">{materials.length}</p>
          </div>
        </div>
        <div className="kpi-card glass-panel">
          <div className="kpi-icon icon-green"><Boxes size={24} /></div>
          <div className="kpi-info">
            <h3>Aktif Envanter Çeşidi</h3>
            <p className="kpi-value">{[...new Set(materials.map(m => m.name))].length}</p>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '24px', marginTop: '40px' }}>
        <div className="glass-panel table-wrapper">
          <h3 className="section-title">Hammadde Listesi</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Malzeme Adı</th>
                <th>Birim</th>
                <th>Mevcut Stok</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="4" className="text-center">Yükleniyor...</td></tr>
              ) : materials.length === 0 ? (
                <tr><td colSpan="4" className="text-center">Henüz malzeme tanımlanmamış.</td></tr>
              ) : (
                materials.map((m) => (
                  <tr key={m.id}>
                    <td>#{m.id}</td>
                    <td className="product-name">{m.name}</td>
                    <td>{m.unit}</td>
                    <td>
                      <span className={`stock-badge ${m.stock_quantity > 50 ? 'stock-high' : 'stock-low'}`}>
                        {m.stock_quantity} {m.unit}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="glass-panel">
          <h3 className="section-title">Yeni Hammadde Tanımla</h3>
          <form className="product-form" style={{ gridTemplateColumns: '1fr' }} onSubmit={addMaterial}>
            <div className="form-group">
              <label>Malzeme Adı</label>
              <input 
                type="text" 
                placeholder="Örn: Kadife Kumaş - Gri" 
                value={name} 
                onChange={e => setName(e.target.value)} 
                required 
              />
            </div>
            <div className="form-group">
              <label>Ölçü Birimi</label>
              <select 
                style={{
                  background: 'rgba(0,0,0,0.2)',
                  border: '1px solid var(--glass-border)',
                  color: 'white',
                  padding: '14px 20px',
                  borderRadius: '12px',
                  fontFamily: 'inherit',
                  fontSize: '1rem',
                  outline: 'none'
                }}
                value={unit} 
                onChange={e => setUnit(e.target.value)} 
                required
              >
                <option value="Metre">Metre</option>
                <option value="Adet">Adet</option>
                <option value="Kg">Kg</option>
                <option value="Litre">Litre</option>
              </select>
            </div>
            <div className="form-group">
              <label>Initial Stok</label>
              <input 
                type="number" 
                step="0.01"
                placeholder="0.00" 
                value={stock} 
                onChange={e => setStock(e.target.value)} 
                required 
              />
            </div>
            <button type="submit" className="btn btn-full" style={{ gridColumn: 'span 1' }}>
              <Plus size={18} />
              <span>Sisteme Ekle</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
