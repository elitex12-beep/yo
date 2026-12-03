import { useState } from 'react';
import { Minus, Plus, ShieldCheck, Truck } from 'lucide-react';
import Modal from '@/components/Modal';
import type { Product } from '@/lib/supabase';
import { formatPrice } from '@/lib/format';

type Props = { product: Product | null; onClose: () => void; onAdd: (p: Product, qty: number) => void };

export default function ProductModal({ product, onClose, onAdd }: Props) {
  const [qty, setQty] = useState(1);
  if (!product) return null;
  const max = Math.min(20, product.stock);
  const soldOut = product.stock <= 0;

  return (
    <Modal open onClose={onClose} width="max-w-4xl">
      <div className="grid md:grid-cols-2">
        <div className="aspect-square bg-cream-200 md:aspect-auto">
          {product.image_url && <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" />}
        </div>
        <div className="flex flex-col p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-leaf-600">{product.category}</p>
          <h2 className="mt-2 font-display text-3xl md:text-4xl">{product.name}</h2>
          <p className="mt-4 text-2xl font-semibold">
            {formatPrice(product.price)}
            {product.compare_price && product.compare_price > product.price && (
              <span className="ml-3 text-base font-normal text-leaf-900/50 line-through">{formatPrice(product.compare_price)}</span>
            )}
            {product.unit && <span className="ml-2 text-base font-normal text-leaf-900/60">/ {product.unit}</span>}
          </p>
          <p className="mt-6 text-leaf-900/75">{product.description}</p>
          <p className={`mt-4 text-sm font-medium ${soldOut ? 'text-clay-600' : product.stock <= 10 ? 'text-honey-700' : 'text-leaf-600'}`}>
            {soldOut ? 'Currently sold out' : product.stock <= 10 ? `Only ${product.stock} left in stock` : 'In stock, ready to ship'}
          </p>
          <div className="mt-8 flex items-center gap-4">
            <div className="flex items-center rounded-full border border-leaf-900/15">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-3 transition hover:text-leaf-600" aria-label="Decrease">
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center font-semibold">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(max, q + 1))} className="p-3 transition hover:text-leaf-600" aria-label="Increase">
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <button
              disabled={soldOut}
              onClick={() => {
                onAdd(product, qty);
                onClose();
              }}
              className="btn-primary flex-1 py-4"
            >
              Add to cart
            </button>
          </div>
          <div className="mt-auto grid gap-3 border-t border-leaf-900/10 pt-6 text-sm text-leaf-900/70">
            <p className="flex items-center gap-3"><ShieldCheck className="h-4 w-4 text-leaf-600" /> Certified organic, traceable to the farm</p>
            <p className="flex items-center gap-3"><Truck className="h-4 w-4 text-leaf-600" /> Delivery across Nepal in 2 to 5 days</p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
