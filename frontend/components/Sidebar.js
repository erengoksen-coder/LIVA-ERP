'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, PackageSearch, DraftingCompass, Truck } from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar glass-panel-no-border">
      <div className="brand">
        <h2>Liva<span className="accent">ERP</span></h2>
        <p>Premium Core</p>
      </div>
      
      <nav className="nav-links">
        <Link href="/" className={`nav-item ${pathname === '/' ? 'active' : ''}`}>
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </Link>
        <Link href="/materials" className={`nav-item ${pathname === '/materials' ? 'active' : ''}`}>
          <PackageSearch size={20} />
          <span>Stok / Malzeme</span>
        </Link>
        <Link href="/bom" className={`nav-item ${pathname === '/bom' ? 'active' : ''}`}>
          <DraftingCompass size={20} />
          <span>BOM Reçete</span>
        </Link>
        <Link href="/orders" className={`nav-item ${pathname === '/orders' ? 'active' : ''}`}>
          <Truck size={20} />
          <span>Sipariş & Sevkiyat</span>
        </Link>
      </nav>
    </aside>
  );
}
