'use client';

import { useState, useEffect } from 'react';
import { Truck, Plus, Search, ClipboardList, TrendingUp, Info, PackageCheck, AlertCircle, X } from 'lucide-react';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Form State
  const [customerName, setCustomerName] = useState('');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('1');

  // Requirement Modal State
  const [showModal, setShowModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [requirements, setRequirements] = useState([]);
  const [reqLoading, setReqLoading] = useState(false);

  const API_URL = 'http://localhost:3000/api';

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [oRes, pRes] = await Promise.all([
        fetch(`${API_URL}/orders`),
        fetch(`${API_URL}/products`)
      ]);
      const oJson = await oRes.json();
      const pJson = await pRes.json();
      
      if (oJson.data) setOrders(oJson.data);
      if (pJson.data) setProducts(pJson.data);
    } catch (err) {
      console.error('Failed to fetch orders data', err);
    } finally {
      setLoading(false);
    }
  };

  const addOrder = async (e) => {
    e.preventDefault();
    if (!customerName || !productId || !quantity) return;

    try {
      const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customerName,
          product_id: parseInt(productId),
          quantity: parseFloat(quantity),
        }),
      });

      if (res.ok) {
        setCustomerName('');
        setQuantity('1');
        fetchData();
      }
    } catch (err) {
      console.error('Failed to create order', err);
    }
  };

  const showRequirements = async (order) => {
    setSelectedOrder(order);
    setShowModal(true);
    setReqLoading(true);
    try {
      const res = await fetch(`${API_URL}/orders/${order.id}/requirements`);
      const json = await res.json();
      if (json.data) setRequirements(json.data);
    } catch (err) {
      console.error('Failed to fetch requirements', err);
    } finally {
      setReqLoading(false);
    }
  };

  return (
    <div className="animate-fade">
      <div className="page-header">
        <h1>Sipariş & Üretim Planlama</h1>
        <p className="subtitle">Müşteri siparişlerini yönetin ve hiyerarşik hammadde gereksinimlerini tek tuşla hesaplayın.</p>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card glass-panel">
          <div className="kpi-icon icon-purple"><ClipboardList size={24} /></div>
          <div className="kpi-info">
            <h3>Bekleyen Sipariş</h3>
            <p className="kpi-value">{orders.filter(o => o.status === 'Pending').length}</p>
          </div>
        </div>
        <div className="kpi-card glass-panel">
          <div className="kpi-icon icon-blue"><TrendingUp size={24} /></div>
          <div className="kpi-info">
            <h3>Üretimdeki Toplam Adet</h3>
            <p className="kpi-value">
              {orders.reduce((acc, o) => acc + (o.status === 'Pending' ? o.quantity : 0), 0)}
            </p>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '24px', marginTop: '40px' }}>
        {/* Orders List */}
        <div className="glass-panel table-wrapper">
          <h3 className="section-title">Aktif Siparişler</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Müşteri</th>
                <th>Ürün</th>
                <th>Adet</th>
                <th>Durum</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="text-center py-8">Yükleniyor...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-8">Henüz sipariş girişi yapılmamış.</td></tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id}>
                    <td>#{o.id}</td>
                    <td className="product-name">{o.customer_name}</td>
                    <td>{o.product_name}</td>
                    <td style={{ fontWeight: 700 }}>{o.quantity} Adet</td>
                    <td>
                      <span className={`status-badge ${o.status.toLowerCase().replace(' ', '-')}`}>
                        {o.status === 'Pending' ? 'Bekliyor' : o.status}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-sm btn-outline" onClick={() => showRequirements(o)}>
                        Analiz Et
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* New Order Form */}
        <div className="glass-panel">
          <h3 className="section-title">Yeni Sipariş Oluştur</h3>
          <form className="product-form" style={{ gridTemplateColumns: '1fr' }} onSubmit={addOrder}>
            <div className="form-group">
              <label>Müşteri Adı / Ünvanı</label>
              <input 
                type="text" 
                placeholder="Örn: Global Mobilya A.Ş." 
                value={customerName} 
                onChange={e => setCustomerName(e.target.value)} 
                required 
              />
            </div>
            <div className="form-group">
              <label>Sipariş Edilen Ürün</label>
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
                value={productId} 
                onChange={e => setProductId(e.target.value)} 
                required
              >
                <option value="">Seçiniz...</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
              ))}
              </select>
            </div>
            <div className="form-group">
              <label>Sipariş Adedi</label>
              <input 
                type="number" 
                min="1"
                value={quantity} 
                onChange={e => setQuantity(e.target.value)} 
                required 
              />
            </div>
            <button type="submit" className="btn btn-full" style={{ gridColumn: 'span 1' }}>
              <Plus size={18} />
              <span>Siparişi Kaydet</span>
            </button>
          </form>

          <div style={{ marginTop: '30px', padding: '20px', background: 'rgba(57, 184, 255, 0.05)', borderRadius: '15px', border: '1px dashed var(--blue)' }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', color: 'var(--blue)' }}>
              <Info size={18} />
              Hatırlatma
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
              Sipariş kaydedildikten sonra 'Analiz Et' butonuna basarak üretim için gereken toplam hammadde listesini görebilirsiniz.
            </p>
          </div>
        </div>
      </div>

      {/* Requirement Analysis Modal */}
      {showModal && (
        <div className="modal-overlay animate-fade">
          <div className="glass-panel modal-content">
            <button className="modal-close" onClick={() => setShowModal(false)}>
              <X size={24} />
            </button>
            
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <PackageCheck size={28} color="var(--accent)" />
              Sanal Üretim Analizi
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '30px' }}>
              {selectedOrder?.customer_name} - {selectedOrder?.product_name} ({selectedOrder?.quantity} Adet)
            </p>

            <div className="requirements-list">
              {reqLoading ? (
                <div className="text-center py-8">Hesaplanıyor...</div>
              ) : requirements.length === 0 ? (
                <div className="text-center py-8" style={{ color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '15px' }}>
                   <AlertCircle size={40} />
                   <p>Bu ürün için henüz bir reçete (BOM) tanımlanmamış. Analiz yapılamıyor.</p>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Hammadde</th>
                      <th>Toplam Gereksinim</th>
                      <th>Birim</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requirements.map((req, idx) => (
                      <tr key={idx}>
                        <td className="product-name">{req.name}</td>
                        <td style={{ fontWeight: '800', color: 'var(--accent)' }}>{req.total_qty.toLocaleString('tr-TR')}</td>
                        <td>{req.unit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <button className="btn btn-full" style={{ marginTop: '30px' }} onClick={() => setShowModal(false)}>
              Kapat
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

