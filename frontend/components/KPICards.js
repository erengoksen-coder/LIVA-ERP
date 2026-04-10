import { Box, TrendingUp, AlertTriangle } from 'lucide-react';

export default function KPICards({ products }) {
  const totalProducts = products.length;
  const totalValue = products.reduce((acc, p) => acc + (p.price * p.stock), 0);
  const lowStock = products.filter(p => p.stock < 5).length;

  return (
    <div className="kpi-grid">
      <div className="kpi-card glass-panel">
        <div className="kpi-icon icon-blue"><Box size={24} /></div>
        <div className="kpi-info">
          <h3>Total Models</h3>
          <p className="kpi-value">{totalProducts}</p>
        </div>
      </div>

      <div className="kpi-card glass-panel">
        <div className="kpi-icon icon-green"><TrendingUp size={24} /></div>
        <div className="kpi-info">
          <h3>Total Envy Value</h3>
          <p className="kpi-value">₺{totalValue.toLocaleString('tr-TR')}</p>
        </div>
      </div>

      <div className="kpi-card glass-panel">
        <div className="kpi-icon icon-red"><AlertTriangle size={24} /></div>
        <div className="kpi-info">
          <h3>Low Stock Alerts</h3>
          <p className="kpi-value kpi-danger">{lowStock}</p>
        </div>
      </div>
    </div>
  );
}
