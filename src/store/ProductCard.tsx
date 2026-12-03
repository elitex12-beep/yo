import { Plus } from 'lucide-react';
import type { Product } from '@/lib/supabase';
import { formatPrice } from '@/lib/format';

type Props = { product: Product; index: number; onOpen: () => void; onAdd: () => void };

export default function ProductCard({ product, index, onOpen, onAdd }: Props) {
  const soldOut = product.stock <= 0;
  const onSale = product.compare_price && product.compare_price > product.price;

  return (
    <article
      className="group flex flex-col animate-fade-up"
      style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
    >
      <button onClick={onOpen} className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-cream-200 text-left">
        {product.image_url && (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-leaf-950/40 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        <div className="absolute left-4 top-4 flex gap-2">
          {soldOut && <span className="rounded-full bg-leaf-950 px-3 py-1 text-xs font-semibold text-cream-50">Sold out</span>}
          {!soldOut && onSale && <span className="rounded-full bg-clay-500 px-3 py-1 text-xs font-semibold text-white">Sale</span>}
          {!soldOut && product.stock <= 10 && <span className="rounded-full bg-honey-100 px-3 py-1 text-xs font-semibold text-honey-800">Only {product.stock} left</span>}
        </div>
      </button>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-leaf-600">{product.category}</p>
          <button onClick={onOpen} className="mt-1 block text-left font-display text-xl transition-colors hover:text-leaf-600">
            {product.name}
          </button>
          <p className="mt-1 text-sm text-leaf-900/60">
            <span className="font-semibold text-leaf-950">{formatPrice(product.price)}</span>
            {onSale && <span className="ml-2 line-through">{formatPrice(product.compare_price!)}</span>}
            {product.unit && <span className="ml-2">/ {product.unit}</span>}
          </p>
        </div>
        <button
          onClick={onAdd}
          disabled={soldOut}
          aria-label={`Add ${product.name} to cart`}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-leaf-800 text-cream-50 transition-all duration-300 hover:rotate-90 hover:bg-leaf-900 disabled:bg-leaf-900/20"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>
    </article>
  );
}
