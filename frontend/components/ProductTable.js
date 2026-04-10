export default function ProductTable({ products, loading }) {
  if (loading) {
    return (
      <div className="glass-panel text-center">
        <div className="spinner"></div>
        <p className="subtitle mt-3">Syncing with Antigravity Core...</p>
      </div>
    );
  }

  return (
    <div className="glass-panel animate-fade table-wrapper" style={{ animationDelay: '0.2s' }}>
      <h3 className="section-title">Envanter (Koltuk Üretim Modelleri)</h3>
      <table className="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Sofa Model (SKU)</th>
            <th>Listed Price</th>
            <th>Stock Level</th>
          </tr>
        </thead>
        <tbody>
          {products.length === 0 ? (
            <tr><td colSpan="4" className="text-center pb-4 pt-4">No products found in DB.</td></tr>
          ) : (
            products.map((p) => (
              <tr key={p.id}>
                <td>#{p.id}</td>
                <td className="product-name">{p.name}</td>
                <td>₺{Number(p.price).toLocaleString('tr-TR')}</td>
                <td>
                  <span className={`stock-badge ${p.stock > 10 ? 'stock-high' : 'stock-low'}`}>
                    {p.stock} Units
                  </span>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
