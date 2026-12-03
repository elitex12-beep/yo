import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { Product } from '@/lib/supabase';
import ProductCard from '@/store/ProductCard';
import { useReveal } from '@/hooks/useReveal';

type Props = { products: Product[]; loading: boolean; error: string; onOpen: (p: Product) => void; onAdd: (p: Product) => void };

export default function ProductGrid({ products, loading, error, onOpen, onAdd }: Props) {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const ref = useReveal<HTMLDivElement>();

  const categories = useMemo(() => ['All', ...Array.from(new Set(products.map((p) => p.category)))], [products]);
  const visible = products.filter(
    (p) => (category === 'All' || p.category === category) && p.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <section id="shop" className="mx-auto max-w-7xl px-6 py-24 md:py-32">
      <div ref={ref} className="reveal flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-leaf-600">The harvest</p>
          <h2 className="mt-3 font-display text-4xl md:text-5xl">Shop the hills of Ilam</h2>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-leaf-900/40" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products" className="input rounded-full pl-11" />
        </div>
      </div>
      <div className="mt-8 flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`rounded-full px-5 py-2 text-sm font-medium transition-all duration-300 ${
              category === c ? 'bg-leaf-800 text-cream-50 shadow-md' : 'bg-leaf-900/5 text-leaf-900 hover:bg-leaf-900/10'
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      {error ? (
        <p className="mt-12 rounded-2xl bg-clay-50 p-6 text-clay-700">{error}</p>
      ) : loading ? (
        <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[4/5] animate-pulse rounded-3xl bg-cream-200" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <p className="mt-12 text-center text-leaf-900/60">No products match your search.</p>
      ) : (
        <div key={category + query} className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} onOpen={() => onOpen(p)} onAdd={() => onAdd(p)} />
          ))}
        </div>
      )}
    </section>
  );
}
