'use client';

import { useState, useEffect } from 'react';
import KPICards from '../components/KPICards';
import ProductTable from '../components/ProductTable';
import ProductForm from '../components/ProductForm';

export default function Dashboard() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const API_URL = 'http://localhost:3000/api/products';

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch(API_URL);
      const json = await res.json();
      if (json.data) {
        setProducts(json.data);
      }
    } catch (err) {
      console.error('Failed to fetch products', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade">
      <div className="page-header">
        <h1>Dashboard Overview</h1>
        <p className="subtitle">Real-time production and inventory data tracking.</p>
      </div>

      <KPICards products={products} />

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '24px', marginTop: '40px' }}>
        <ProductTable products={products} loading={loading} />
        <ProductForm onProductAdded={fetchProducts} />
      </div>
    </div>
  );
}
