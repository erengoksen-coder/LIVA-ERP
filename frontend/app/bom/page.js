'use client';

import { useState, useEffect } from 'react';
import { DraftingCompass, Plus, ArrowRight, Trash2, ListChecks, Info, Package, Boxes, Layers } from 'lucide-react';

export default function BOMPage() {
  const [products, setProducts] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [recipe, setRecipe] = useState([]);
  const [loading, setLoading] = useState(false);

  // Form State
  const [itemType, setItemType] = useState('Material'); // 'Material' or 'Product'
  const [targetId, setTargetId] = useState('');
  const [quantity, setQuantity] = useState('');

  const API_URL = 'http://localhost:3000/api';

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (selectedProductId) {
      fetchRecipe(selectedProductId);
    } else {
      setRecipe([]);
    }
  }, [selectedProductId]);

  const fetchInitialData = async () => {
    try {
      const [pRes, mRes] = await Promise.all([
        fetch(`${API_URL}/products`),
        fetch(`${API_URL}/materials`)
      ]);
      const pJson = await pRes.json();
      const mJson = await mRes.json();
      
      if (pJson.data) setProducts(pJson.data);
      if (mJson.data) setMaterials(mJson.data);
    } catch (err) {
      console.error('Failed to fetch initial data', err);
    }
  };

  const fetchRecipe = async (pid) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/bom/${pid}`);
      const json = await res.json();
      if (json.data) setRecipe(json.data);
    } catch (err) {
      console.error('Failed to fetch recipe', err);
    } finally {
      setLoading(false);
    }
  };

  const addBOMItem = async (e) => {
    e.preventDefault();
    if (!selectedProductId || !targetId || !quantity) return;

    const payload = {
      product_id: parseInt(selectedProductId),
      quantity_required: parseFloat(quantity),
    };

    if (itemType === 'Material') {
      payload.material_id = parseInt(targetId);
    } else {
      payload.component_product_id = parseInt(targetId);
    }

    try {
      const res = await fetch(`${API_URL}/bom`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setQuantity('');
        setTargetId('');
        fetchRecipe(selectedProductId);
      }
    } catch (err) {
      console.error('Failed to add BOM item', err);
    }
  };

  return (
    <div className="animate-fade">
      <div className="page-header">
        <h1>Gelişmiş BOM / Reçete Yönetimi</h1>
        <p className="subtitle">Ürünlerin içine hem hammadde hem de diğer alt ürünleri (iskelet, berjer vb.) ekleyebilirsiniz.</p>
      </div>

      {/* Product Selection */}
      <div className="glass-panel mb-8">
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ flex: 1 }}>
            <label className="form-label" style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)' }}>
              Reçetesi Düzenlenecek Ana Ürün / Takım
            </label>
            <select 
              className="glass-input w-full"
              style={{
                width: '100%',
                background: 'rgba(0,0,0,0.2)',
                border: '1px solid var(--glass-border)',
                color: 'white',
                padding: '14px 20px',
                borderRadius: '12px',
                fontSize: '1rem',
                outline: 'none'
              }}
              value={selectedProductId} 
              onChange={e => setSelectedProductId(e.target.value)}
            >
              <option value="">Ürün Seçiniz...</option>
              {products.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="glass-info-badge" style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(0, 240, 255, 0.05)', padding: '15px 25px', borderRadius: '15px', border: '1px dashed var(--accent)' }}>
            <Layers size={20} color="var(--accent)" />
            <p style={{ fontSize: '0.9rem', color: 'var(--accent)' }}>Hiyerarşik reçete yapısı aktif.</p>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '24px' }}>
        {/* Recipe List */}
        <div className="glass-panel table-wrapper">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <h3 className="section-title" style={{ margin: 0 }}>Üretim Reçetesi (Bileşenler)</h3>
            {selectedProductId && <span className="badge-outline">{recipe.length} Kalem Tanımlı</span>}
          </div>
          
          <table className="data-table">
            <thead>
              <tr>
                <th>Tür</th>
                <th>Bileşen Adı</th>
                <th>Miktar</th>
                <th>Birim</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {!selectedProductId ? (
                <tr><td colSpan="5" className="text-center py-8">Lütfen yukarıdan bir ürün seçiniz.</td></tr>
              ) : loading ? (
                <tr><td colSpan="5" className="text-center py-8">Yükleniyor...</td></tr>
              ) : recipe.length === 0 ? (
                <tr><td colSpan="5" className="text-center py-8">Henüz bileşen tanımlanmamış.</td></tr>
              ) : (
                recipe.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {r.type === 'Material' ? (
                        <div className="flex items-center gap-2 text-blue-400">
                          <Package size={16} />
                          <span style={{ fontSize: '0.8rem' }}>Hammadde</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-purple-400">
                          <Boxes size={16} />
                          <span style={{ fontSize: '0.8rem' }}>Alt Ürün</span>
                        </div>
                      )}
                    </td>
                    <td className="product-name">{r.name}</td>
                    <td style={{ fontWeight: '800', color: 'var(--accent)' }}>{r.quantity_required.toLocaleString('tr-TR')}</td>
                    <td>{r.unit}</td>
                    <td>
                      <button className="btn-icon text-red">
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Add Item Form */}
        <div className="glass-panel">
          <h3 className="section-title">Bileşen Ekle</h3>
          
          <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
            <button 
              className={`btn btn-sm ${itemType === 'Material' ? '' : 'btn-outline'}`}
              style={{ flex: 1 }}
              onClick={() => { setItemType('Material'); setTargetId(''); }}
            >
              Hammadde
            </button>
            <button 
              className={`btn btn-sm ${itemType === 'Product' ? '' : 'btn-outline'}`}
              style={{ flex: 1 }}
              onClick={() => { setItemType('Product'); setTargetId(''); }}
            >
              Alt Ürün
            </button>
          </div>

          <form className="product-form" style={{ gridTemplateColumns: '1fr' }} onSubmit={addBOMItem}>
            <div className="form-group">
              <label>{itemType === 'Material' ? 'Hammadde Seçin' : 'Alt Ürün Seçin'}</label>
              <select 
                style={{
                  background: 'rgba(0,0,0,0.2)',
                  border: '1px solid var(--glass-border)',
                  color: 'white',
                  padding: '14px 20px',
                  borderRadius: '12px',
                  fontSize: '1rem',
                  outline: 'none'
                }}
                value={targetId} 
                onChange={e => setTargetId(e.target.value)} 
                required
              >
                <option value="">Seçiniz...</option>
                {itemType === 'Material' ? (
                  materials.map(m => (
                    <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
                  ))
                ) : (
                  products
                    .filter(p => p.id !== parseInt(selectedProductId)) // Don't allow self-reference
                    .map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))
                )}
              </select>
            </div>
            <div className="form-group">
              <label>Sarfiyat Miktarı</label>
              <input 
                type="number" 
                step="0.01"
                placeholder={itemType === 'Material' ? '0.00' : '1'} 
                value={quantity} 
                onChange={e => setQuantity(e.target.value)} 
                required 
                disabled={!selectedProductId}
              />
            </div>
            <button 
              type="submit" 
              className="btn btn-full" 
              style={{ gridColumn: 'span 1' }}
              disabled={!selectedProductId || !targetId}
            >
              <Plus size={18} />
              <span>Reçeteye Ekle</span>
            </button>
          </form>

          <div style={{ marginTop: '30px', padding: '20px', background: 'rgba(255,255,255,0.02)', borderRadius: '15px', border: '1px solid var(--glass-border)' }}>
            <h4 style={{ marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ListChecks size={18} color="var(--success)" />
              Hiyerarşik Yapı
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
              Ürün seti (Takım) oluştururken alt koltukları, tekil ürünlerde ise hammaddeleri ekleyebilirsiniz.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
