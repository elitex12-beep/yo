import { useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import Modal from '@/components/Modal';
import { supabase, type Product } from '@/lib/supabase';
import { slugify } from '@/lib/format';
import { ImageUpload, Toggle } from '@/admin/ui';

type Props = { product: Product | null; onClose: () => void; onSaved: () => void };

const CATEGORIES = ['Tea', 'Honey', 'Spices', 'Fresh Produce', 'Gifts'];

export default function ProductEditor({ product, onClose, onSaved }: Props) {
  const [form, setForm] = useState({
    name: product?.name ?? '',
    category: product?.category ?? 'Tea',
    description: product?.description ?? '',
    price: product?.price?.toString() ?? '',
    compare_price: product?.compare_price?.toString() ?? '',
    unit: product?.unit ?? '',
    stock: product?.stock?.toString() ?? '0',
    image_url: product?.image_url ?? '',
    is_featured: product?.is_featured ?? false,
    is_active: product?.is_active ?? true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const price = Number(form.price);
    const stock = Number(form.stock);
    const compare = form.compare_price ? Number(form.compare_price) : null;
    if (!form.name.trim()) return setError('Name is required.');
    if (!Number.isFinite(price) || price < 0) return setError('Enter a valid price.');
    if (!Number.isInteger(stock) || stock < 0) return setError('Stock must be a whole number.');
    if (compare !== null && (!Number.isFinite(compare) || compare < 0)) return setError('Enter a valid compare-at price.');
    if (form.image_url && !/^https:\/\//i.test(form.image_url)) return setError('Image link must start with https://');

    const payload = {
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim(),
      price,
      compare_price: compare,
      unit: form.unit.trim(),
      stock,
      image_url: form.image_url,
      is_featured: form.is_featured,
      is_active: form.is_active,
      updated_at: new Date().toISOString(),
    };

    setBusy(true);
    setError('');
    const { error: err } = product
      ? await supabase.from('products').update(payload).eq('id', product.id)
      : await supabase.from('products').insert({ ...payload, slug: `${slugify(payload.name)}-${Date.now().toString(36)}` });
    setBusy(false);
    if (err) return setError('Could not save the product. Please try again.');
    onSaved();
  };

  return (
    <Modal open onClose={onClose} width="max-w-3xl" title={product ? 'Edit product' : 'New product'}>
      <form onSubmit={submit} className="grid gap-6 p-6 md:grid-cols-5">
        <div className="md:col-span-2">
          <label className="label">Product image</label>
          <ImageUpload value={form.image_url} onChange={(url) => set('image_url', url)} />
        </div>
        <div className="grid gap-4 md:col-span-3">
          <div><label className="label">Name</label><input required maxLength={120} className="input" value={form.name} onChange={(e) => set('name', e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Category</label>
              <select className="input" value={form.category} onChange={(e) => set('category', e.target.value)}>
                {Array.from(new Set([...CATEGORIES, form.category])).map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div><label className="label">Unit / size</label><input maxLength={40} className="input" value={form.unit} onChange={(e) => set('unit', e.target.value)} placeholder="250 g" /></div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div><label className="label">Price (Rs.)</label><input required inputMode="decimal" className="input" value={form.price} onChange={(e) => set('price', e.target.value)} /></div>
            <div><label className="label">Was (Rs.)</label><input inputMode="decimal" className="input" value={form.compare_price} onChange={(e) => set('compare_price', e.target.value)} placeholder="Optional" /></div>
            <div><label className="label">Stock</label><input required inputMode="numeric" className="input" value={form.stock} onChange={(e) => set('stock', e.target.value)} /></div>
          </div>
          <div><label className="label">Description</label><textarea rows={4} maxLength={1000} className="input" value={form.description} onChange={(e) => set('description', e.target.value)} /></div>
          <div className="flex flex-wrap gap-6">
            <Toggle label="Visible in store" checked={form.is_active} onChange={(v) => set('is_active', v)} />
            <Toggle label="Featured" checked={form.is_featured} onChange={(v) => set('is_featured', v)} />
          </div>
          {error && <p className="rounded-xl bg-clay-50 p-3 text-sm text-clay-700">{error}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
            <button disabled={busy} className="btn-primary">{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save product</button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
