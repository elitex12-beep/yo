import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Eye, EyeOff, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { supabase, type Product } from '@/lib/supabase';
import { formatPrice } from '@/lib/format';
import { PageHeader } from '@/admin/ui';
import ProductEditor from '@/admin/ProductEditor';
import Modal from '@/components/Modal';

export default function ProductsPanel() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const load = useCallback(async () => {
    const { data, error: err } = await supabase.from('products').select('*').order('created_at');
    setLoading(false);
    if (err || !data) return setError('Could not load products.');
    setError('');
    setProducts(data as Product[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const patch = async (p: Product, change: Partial<Product>) => {
    setProducts((list) => list.map((x) => (x.id === p.id ? { ...x, ...change } : x)));
    const { error: err } = await supabase.from('products').update(change).eq('id', p.id);
    if (err) {
      setError('Could not update the product.');
      load();
    }
  };

  const remove = async () => {
    if (!deleting) return;
    const { error: err } = await supabase.from('products').delete().eq('id', deleting.id);
    setDeleting(null);
    if (err) return setError('Could not delete the product.');
    load();
  };

  const visible = products.filter((p) => `${p.name} ${p.category}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <PageHeader
        title="Products"
        subtitle={`${products.length} products in your catalog`}
        action={<button onClick={() => setEditing('new')} className="btn-primary"><Plus className="h-4 w-4" /> Add product</button>}
      />
      <div className="relative mb-6 max-w-sm">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-leaf-900/40" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products" className="input rounded-full bg-white pl-11" />
      </div>
      {error && <p className="mb-4 rounded-xl bg-clay-50 p-3 text-sm text-clay-700">{error}</p>}
      <div className="overflow-hidden rounded-3xl border border-leaf-900/10 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-leaf-900/10 bg-cream-50 text-left text-xs uppercase tracking-wider text-leaf-900/50">
              <tr><th className="p-4">Product</th><th className="p-4">Price</th><th className="p-4">Stock</th><th className="p-4">Status</th><th className="p-4 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-leaf-900/5">
              {loading && <tr><td colSpan={5} className="p-8 text-center text-leaf-900/50">Loading...</td></tr>}
              {!loading && visible.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-leaf-900/50">No products found.</td></tr>}
              {visible.map((p) => (
                <tr key={p.id} className="transition hover:bg-cream-50">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img src={p.image_url} alt="" className="h-12 w-12 rounded-xl bg-cream-200 object-cover" />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{p.name}</p>
                        <p className="text-xs text-leaf-900/50">{p.category}{p.unit && ` · ${p.unit}`}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 font-medium">{formatPrice(p.price)}</td>
                  <td className="p-4"><span className={p.stock === 0 ? 'font-semibold text-clay-600' : p.stock <= 10 ? 'font-semibold text-honey-700' : ''}>{p.stock}</span></td>
                  <td className="p-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${p.is_active ? 'bg-leaf-100 text-leaf-700' : 'bg-leaf-900/5 text-leaf-900/50'}`}>{p.is_active ? 'Live' : 'Hidden'}</span>
                  </td>
                  <td className="p-4">
                    <div className="flex justify-end gap-1">
                      <IconBtn label={p.is_featured ? 'Unfeature' : 'Feature'} onClick={() => patch(p, { is_featured: !p.is_featured })}>
                        <Star className={`h-4 w-4 ${p.is_featured ? 'fill-honey-400 text-honey-500' : ''}`} />
                      </IconBtn>
                      <IconBtn label={p.is_active ? 'Hide' : 'Publish'} onClick={() => patch(p, { is_active: !p.is_active })}>
                        {p.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </IconBtn>
                      <IconBtn label="Edit" onClick={() => setEditing(p)}><Pencil className="h-4 w-4" /></IconBtn>
                      <IconBtn label="Delete" onClick={() => setDeleting(p)} danger><Trash2 className="h-4 w-4" /></IconBtn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {editing && (
        <ProductEditor
          product={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
      <Modal open={!!deleting} onClose={() => setDeleting(null)} width="max-w-md" title="Delete product">
        <div className="p-6">
          <p className="text-leaf-900/70">Delete <b className="text-leaf-950">{deleting?.name}</b>? Past orders keep their details, but the product will be removed from the store. To keep it but stop selling, hide it instead.</p>
          <div className="mt-6 flex justify-end gap-3">
            <button onClick={() => setDeleting(null)} className="btn-ghost">Cancel</button>
            <button onClick={remove} className="btn bg-clay-600 text-white hover:bg-clay-700">Delete</button>
          </div>
        </div>
      </Modal>
    </>
  );
}

function IconBtn({ children, label, onClick, danger }: { children: ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} title={label} aria-label={label} className={`rounded-lg p-2 text-leaf-900/60 transition ${danger ? 'hover:bg-clay-50 hover:text-clay-600' : 'hover:bg-leaf-900/5 hover:text-leaf-900'}`}>
      {children}
    </button>
  );
}
