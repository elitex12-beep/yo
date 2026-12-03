import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, Banknote, Package, ShieldAlert, ShoppingCart } from 'lucide-react';
import { supabase, type Order, type Product } from '@/lib/supabase';
import { formatDate, formatPrice } from '@/lib/format';
import { Card, PageHeader } from '@/admin/ui';
import { StatusBadge } from '@/admin/OrdersPanel';
import type { Tab } from '@/admin/AdminApp';

type Stats = { products: Product[]; orders: Order[]; threats: number };

export default function Overview({ onNavigate }: { onNavigate: (t: Tab) => void }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      const since = new Date(Date.now() - 86_400_000).toISOString();
      const [p, o, s] = await Promise.all([
        supabase.from('products').select('*'),
        supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(200),
        supabase.from('security_events').select('id', { count: 'exact', head: true }).gte('created_at', since),
      ]);
      if (p.error || o.error || s.error) {
        setError('Could not load dashboard data.');
        return;
      }
      setStats({ products: p.data as Product[], orders: o.data as Order[], threats: s.count ?? 0 });
    })();
  }, []);

  if (error) return <p className="rounded-2xl bg-clay-50 p-6 text-clay-700">{error}</p>;
  if (!stats) return <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-32 animate-pulse rounded-3xl bg-white" />)}</div>;

  const revenue = stats.orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total), 0);
  const pending = stats.orders.filter((o) => o.status === 'pending').length;
  const lowStock = stats.products.filter((p) => p.is_active && p.stock <= 10);

  const cards = [
    { label: 'Revenue', value: formatPrice(revenue), icon: Banknote, tone: 'bg-leaf-100 text-leaf-700', tab: 'orders' as Tab },
    { label: 'Pending orders', value: pending, icon: ShoppingCart, tone: 'bg-honey-100 text-honey-700', tab: 'orders' as Tab },
    { label: 'Products live', value: stats.products.filter((p) => p.is_active).length, icon: Package, tone: 'bg-cream-200 text-leaf-800', tab: 'products' as Tab },
    { label: 'Threats blocked (24h)', value: stats.threats, icon: ShieldAlert, tone: 'bg-clay-100 text-clay-700', tab: 'security' as Tab },
  ];

  return (
    <>
      <PageHeader title="Good day" subtitle="Here is how the store is doing." />
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, tone, tab }) => (
          <button key={label} onClick={() => onNavigate(tab)} className="group rounded-3xl border border-leaf-900/10 bg-white p-6 text-left transition-all hover:-translate-y-1 hover:shadow-lg">
            <span className={`grid h-11 w-11 place-items-center rounded-2xl ${tone}`}><Icon className="h-5 w-5" /></span>
            <p className="mt-4 text-sm text-leaf-900/60">{label}</p>
            <p className="mt-1 font-display text-3xl">{value}</p>
          </button>
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl">Recent orders</h2>
            <button onClick={() => onNavigate('orders')} className="flex items-center gap-1 text-sm font-medium text-leaf-600 hover:text-leaf-800">View all <ArrowRight className="h-4 w-4" /></button>
          </div>
          {stats.orders.length === 0 ? (
            <p className="py-8 text-center text-sm text-leaf-900/50">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-leaf-900/10">
              {stats.orders.slice(0, 6).map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">{o.customer_name}</p>
                    <p className="text-xs text-leaf-900/50">{o.order_number} &middot; {formatDate(o.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <StatusBadge status={o.status} />
                    <span className="w-24 text-right font-semibold">{formatPrice(o.total)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="mb-4 flex items-center gap-2 font-display text-xl"><AlertTriangle className="h-5 w-5 text-honey-500" /> Low stock</h2>
          {lowStock.length === 0 ? (
            <p className="py-8 text-center text-sm text-leaf-900/50">All products are well stocked.</p>
          ) : (
            <ul className="space-y-3">
              {lowStock.map((p) => (
                <li key={p.id} className="flex items-center gap-3 text-sm">
                  <img src={p.image_url} alt="" className="h-10 w-10 rounded-xl object-cover" />
                  <span className="flex-1 truncate">{p.name}</span>
                  <span className={`font-semibold ${p.stock === 0 ? 'text-clay-600' : 'text-honey-700'}`}>{p.stock}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
