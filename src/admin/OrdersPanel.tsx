import { useCallback, useEffect, useState } from 'react';
import { MapPin, Phone, Mail, RefreshCw } from 'lucide-react';
import { supabase, type Order, type OrderStatus } from '@/lib/supabase';
import { formatDate, formatPrice } from '@/lib/format';
import { PageHeader } from '@/admin/ui';
import Modal from '@/components/Modal';

const STATUSES: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

const tones: Record<OrderStatus, string> = {
  pending: 'bg-honey-100 text-honey-800',
  confirmed: 'bg-sky-100 text-sky-800',
  shipped: 'bg-leaf-100 text-leaf-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-clay-100 text-clay-700',
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${tones[status]}`}>{status}</span>;
}

export default function OrdersPanel() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const [open, setOpen] = useState<Order | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: err } = await supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(500);
    setLoading(false);
    if (err || !data) return setError('Could not load orders.');
    setError('');
    setOrders(data as Order[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (order: Order, status: OrderStatus) => {
    const { error: err } = await supabase.from('orders').update({ status }).eq('id', order.id);
    if (err) return setError('Could not update the order status.');
    setOrders((list) => list.map((o) => (o.id === order.id ? { ...o, status } : o)));
    setOpen((o) => (o && o.id === order.id ? { ...o, status } : o));
  };

  const visible = filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  return (
    <>
      <PageHeader
        title="Orders"
        subtitle={`${orders.length} orders received`}
        action={<button onClick={load} className="btn-ghost bg-white"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>}
      />
      <div className="mb-6 flex flex-wrap gap-2">
        {(['all', ...STATUSES] as const).map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`rounded-full px-4 py-2 text-sm font-medium capitalize transition ${filter === s ? 'bg-leaf-800 text-cream-50' : 'bg-white text-leaf-900 hover:bg-leaf-900/5'}`}>
            {s} {s !== 'all' && <span className="ml-1 opacity-60">{orders.filter((o) => o.status === s).length}</span>}
          </button>
        ))}
      </div>
      {error && <p className="mb-4 rounded-xl bg-clay-50 p-3 text-sm text-clay-700">{error}</p>}
      <div className="overflow-hidden rounded-3xl border border-leaf-900/10 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-leaf-900/10 bg-cream-50 text-left text-xs uppercase tracking-wider text-leaf-900/50">
              <tr><th className="p-4">Order</th><th className="p-4">Customer</th><th className="p-4">Items</th><th className="p-4">Total</th><th className="p-4">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-leaf-900/5">
              {!loading && visible.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-leaf-900/50">No orders here yet.</td></tr>}
              {visible.map((o) => (
                <tr key={o.id} onClick={() => setOpen(o)} className="cursor-pointer transition hover:bg-cream-50">
                  <td className="p-4"><p className="font-medium">{o.order_number}</p><p className="text-xs text-leaf-900/50">{formatDate(o.created_at)}</p></td>
                  <td className="p-4"><p>{o.customer_name}</p><p className="text-xs text-leaf-900/50">{o.city}</p></td>
                  <td className="p-4">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                  <td className="p-4 font-semibold">{formatPrice(o.total)}</td>
                  <td className="p-4"><StatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Modal open={!!open} onClose={() => setOpen(null)} width="max-w-2xl" title={open?.order_number}>
        {open && (
          <div className="space-y-6 p-6">
            <div>
              <p className="label">Status</p>
              <div className="flex flex-wrap gap-2">
                {STATUSES.map((s) => (
                  <button key={s} onClick={() => setStatus(open, s)} className={`rounded-full px-4 py-2 text-sm font-medium capitalize transition ${open.status === s ? 'bg-leaf-800 text-cream-50' : 'bg-leaf-900/5 hover:bg-leaf-900/10'}`}>{s}</button>
                ))}
              </div>
            </div>
            <div className="grid gap-3 rounded-2xl bg-cream-100 p-5 text-sm">
              <p className="font-display text-lg">{open.customer_name}</p>
              <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-leaf-600" />{open.phone}</p>
              <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-leaf-600" />{open.email}</p>
              <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-leaf-600" />{open.address}, {open.city}</p>
              {open.notes && <p className="text-leaf-900/70">Note: {open.notes}</p>}
            </div>
            <ul className="divide-y divide-leaf-900/10">
              {open.items.map((i) => (
                <li key={i.product_id} className="flex items-center gap-3 py-3 text-sm">
                  <img src={i.image_url} alt="" className="h-12 w-12 rounded-xl object-cover" />
                  <span className="flex-1">{i.quantity} x {i.name} <span className="text-leaf-900/50">{i.unit}</span></span>
                  <span className="font-medium">{formatPrice(i.price * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="space-y-1 border-t border-leaf-900/10 pt-4 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(open.subtotal)}</span></div>
              <div className="flex justify-between"><span>Delivery</span><span>{Number(open.shipping) ? formatPrice(open.shipping) : 'Free'}</span></div>
              <div className="flex justify-between text-base font-semibold"><span>Total</span><span>{formatPrice(open.total)}</span></div>
              <p className="pt-2 text-xs text-leaf-900/40">Placed from network {open.client_ip || 'unknown'}</p>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
