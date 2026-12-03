import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Lock } from 'lucide-react';
import Modal from '@/components/Modal';
import type { Cart } from '@/hooks/useCart';
import { supabase, type SiteSettings } from '@/lib/supabase';
import { formatPrice } from '@/lib/format';

type Props = { open: boolean; onClose: () => void; cart: Cart; settings: SiteSettings; onPlaced: () => void };

const empty = { name: '', email: '', phone: '', address: '', city: '', notes: '' };

export default function CheckoutModal({ open, onClose, cart, settings, onPlaced }: Props) {
  const [form, setForm] = useState(empty);
  const [website, setWebsite] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState<{ order_number: string; total: number } | null>(null);

  const shipping = cart.subtotal >= Number(settings.free_shipping_over) ? 0 : Number(settings.shipping_fee);
  const set = (k: keyof typeof empty) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { data, error: rpcError } = await supabase.rpc('place_order', {
      p_customer: form,
      p_items: cart.lines.map((l) => ({ product_id: l.product.id, quantity: l.quantity })),
      p_honeypot: website,
    });
    setBusy(false);
    if (rpcError || !data) {
      setError('We could not reach the store. Please check your connection and try again.');
      return;
    }
    if (!data.ok) {
      setError(typeof data.error === 'string' ? data.error : 'Something went wrong.');
      return;
    }
    setPlaced({ order_number: data.order_number, total: data.total });
    cart.clear();
    setForm(empty);
    onPlaced();
  };

  const close = () => {
    setPlaced(null);
    setError('');
    onClose();
  };

  return (
    <Modal open={open} onClose={close} width="max-w-3xl" title={placed ? undefined : 'Checkout'}>
      {placed ? (
        <div className="flex flex-col items-center p-12 text-center animate-scale-in">
          <CheckCircle2 className="h-16 w-16 text-leaf-500" />
          <h2 className="mt-6 font-display text-3xl">Thank you, your order is in.</h2>
          <p className="mt-3 text-leaf-900/70">Order <b className="text-leaf-950">{placed.order_number}</b> totalling <b className="text-leaf-950">{formatPrice(placed.total)}</b>.</p>
          <p className="mt-1 text-sm text-leaf-900/60">We will call you to confirm delivery. Payment is cash on delivery.</p>
          <button onClick={close} className="btn-primary mt-8">Back to the shop</button>
        </div>
      ) : (
        <form onSubmit={submit} className="grid gap-8 p-6 md:grid-cols-5">
          <div className="grid gap-4 md:col-span-3">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Full name</label><input required maxLength={100} className="input" value={form.name} onChange={set('name')} /></div>
              <div><label className="label">Phone</label><input required maxLength={20} className="input" value={form.phone} onChange={set('phone')} placeholder="98XXXXXXXX" /></div>
            </div>
            <div><label className="label">Email</label><input required type="email" maxLength={200} className="input" value={form.email} onChange={set('email')} /></div>
            <div><label className="label">Delivery address</label><input required maxLength={300} className="input" value={form.address} onChange={set('address')} /></div>
            <div><label className="label">City</label><input required maxLength={100} className="input" value={form.city} onChange={set('city')} /></div>
            <div><label className="label">Notes (optional)</label><textarea maxLength={500} rows={2} className="input" value={form.notes} onChange={set('notes')} /></div>
            <div className="absolute -left-[9999px]" aria-hidden="true">
              <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
            </div>
          </div>
          <div className="flex flex-col rounded-2xl bg-cream-100 p-5 md:col-span-2">
            <p className="label">Order summary</p>
            <ul className="space-y-3 text-sm">
              {cart.lines.map((l) => (
                <li key={l.product.id} className="flex justify-between gap-3">
                  <span className="truncate">{l.quantity} x {l.product.name}</span>
                  <span className="shrink-0">{formatPrice(l.product.price * l.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 space-y-2 border-t border-leaf-900/10 pt-4 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(cart.subtotal)}</span></div>
              <div className="flex justify-between"><span>Delivery</span><span>{shipping ? formatPrice(shipping) : 'Free'}</span></div>
              <div className="flex justify-between text-base font-semibold"><span>Total</span><span>{formatPrice(cart.subtotal + shipping)}</span></div>
            </div>
            {error && <p className="mt-4 rounded-xl bg-clay-50 p-3 text-sm text-clay-700 animate-fade-in">{error}</p>}
            <button disabled={busy || cart.lines.length === 0} className="btn-primary mt-6 w-full py-4">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />} Place order
            </button>
            <p className="mt-3 text-center text-xs text-leaf-900/50">Cash on delivery. Prices verified securely by our server.</p>
          </div>
        </form>
      )}
    </Modal>
  );
}
