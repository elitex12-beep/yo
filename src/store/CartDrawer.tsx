import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import Modal from '@/components/Modal';
import type { Cart } from '@/hooks/useCart';
import type { SiteSettings } from '@/lib/supabase';
import { formatPrice } from '@/lib/format';

type Props = { open: boolean; onClose: () => void; cart: Cart; settings: SiteSettings; onCheckout: () => void };

export default function CartDrawer({ open, onClose, cart, settings, onCheckout }: Props) {
  const freeOver = Number(settings.free_shipping_over);
  const remaining = Math.max(0, freeOver - cart.subtotal);
  const progress = freeOver > 0 ? Math.min(100, (cart.subtotal / freeOver) * 100) : 100;

  return (
    <Modal open={open} onClose={onClose} variant="drawer" width="max-w-md" title="Your cart">
      {cart.lines.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-leaf-100 text-leaf-700">
            <ShoppingBag className="h-7 w-7" />
          </span>
          <p className="font-display text-xl">Your cart is empty</p>
          <p className="text-sm text-leaf-900/60">Fresh tea and honey are waiting for you.</p>
          <button onClick={onClose} className="btn-primary mt-2">Continue shopping</button>
        </div>
      ) : (
        <>
          <div className="border-b border-leaf-900/10 px-6 py-4">
            <p className="text-sm text-leaf-900/70">
              {remaining > 0 ? <>Add <b className="text-leaf-950">{formatPrice(remaining)}</b> more for free delivery</> : 'You have unlocked free delivery'}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-leaf-900/10">
              <div className="h-full rounded-full bg-honey-400 transition-all duration-700" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <ul className="flex-1 divide-y divide-leaf-900/10 overflow-y-auto px-6">
            {cart.lines.map(({ product, quantity }) => (
              <li key={product.id} className="flex gap-4 py-5 animate-fade-in">
                <img src={product.image_url} alt="" className="h-20 w-20 rounded-2xl object-cover" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="truncate font-medium">{product.name}</p>
                  <p className="text-xs text-leaf-900/60">{product.unit}</p>
                  <div className="mt-auto flex items-center justify-between">
                    <div className="flex items-center rounded-full border border-leaf-900/15">
                      <button onClick={() => cart.setQuantity(product.id, quantity - 1)} className="p-2" aria-label="Decrease">
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold">{quantity}</span>
                      <button onClick={() => cart.setQuantity(product.id, quantity + 1)} className="p-2" aria-label="Increase">
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <p className="text-sm font-semibold">{formatPrice(product.price * quantity)}</p>
                  </div>
                </div>
                <button onClick={() => cart.setQuantity(product.id, 0)} className="self-start p-1 text-leaf-900/40 transition hover:text-clay-600" aria-label="Remove">
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
          <div className="border-t border-leaf-900/10 p-6">
            <div className="mb-4 flex justify-between text-lg">
              <span>Subtotal</span>
              <span className="font-semibold">{formatPrice(cart.subtotal)}</span>
            </div>
            <button onClick={onCheckout} className="btn-primary w-full py-4">Checkout</button>
            <p className="mt-3 text-center text-xs text-leaf-900/50">Delivery and final prices confirmed at checkout</p>
          </div>
        </>
      )}
    </Modal>
  );
}
