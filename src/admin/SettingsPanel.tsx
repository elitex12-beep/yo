import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { updateSettings, type SiteSettings } from '@/lib/supabase';
import { Card, ImageUpload, PageHeader, Toggle } from '@/admin/ui';

type Props = { settings: SiteSettings; onSaved: (s: SiteSettings) => void };

const textFields: { key: keyof SiteSettings; label: string; long?: boolean }[] = [
  { key: 'store_name', label: 'Store name' },
  { key: 'tagline', label: 'Tagline' },
  { key: 'announcement', label: 'Announcement bar (leave empty to hide)' },
  { key: 'hero_title', label: 'Homepage headline' },
  { key: 'hero_subtitle', label: 'Homepage intro text', long: true },
];

const contactFields: { key: keyof SiteSettings; label: string }[] = [
  { key: 'contact_email', label: 'Email' },
  { key: 'contact_phone', label: 'Phone' },
  { key: 'address', label: 'Address' },
];

export default function SettingsPanel({ settings, onSaved }: Props) {
  const [form, setForm] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: v }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.hero_image_url && !/^https:\/\//i.test(form.hero_image_url)) return setError('Hero image link must start with https://');
    setBusy(true);
    setError('');
    try {
      const next = await updateSettings({
        store_name: form.store_name.trim() || 'Ilam Organic',
        tagline: form.tagline,
        announcement: form.announcement,
        hero_title: form.hero_title,
        hero_subtitle: form.hero_subtitle,
        hero_image_url: form.hero_image_url,
        store_status: form.store_status,
        maintenance_message: form.maintenance_message,
        contact_email: form.contact_email,
        contact_phone: form.contact_phone,
        address: form.address,
        free_shipping_over: Number(form.free_shipping_over) || 0,
        shipping_fee: Number(form.shipping_fee) || 0,
      });
      onSaved(next);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  };

  const live = form.store_status === 'live';

  return (
    <form onSubmit={submit}>
      <PageHeader
        title="Site settings"
        subtitle="Edit what customers see on the storefront."
        action={
          <div className="flex items-center gap-3">
            {saved && <span className="flex items-center gap-1 text-sm text-leaf-600 animate-fade-in"><CheckCircle2 className="h-4 w-4" /> Saved</span>}
            <button disabled={busy} className="btn-primary">{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save changes</button>
          </div>
        }
      />
      {error && <p className="mb-4 rounded-xl bg-clay-50 p-3 text-sm text-clay-700">{error}</p>}
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <h2 className="mb-4 font-display text-xl">Store status</h2>
            <div className={`flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between ${live ? 'bg-leaf-50' : 'bg-honey-50'}`}>
              <div>
                <p className="font-semibold">{live ? 'Store is live' : 'Maintenance mode is on'}</p>
                <p className="text-sm text-leaf-900/60">{live ? 'Customers can browse and place orders.' : 'Customers see the maintenance message and cannot order.'}</p>
              </div>
              <Toggle label={live ? 'Live' : 'Offline'} checked={live} onChange={(v) => set('store_status', v ? 'live' : 'maintenance')} />
            </div>
            {!live && (
              <div className="mt-4"><label className="label">Maintenance message</label><input className="input" value={form.maintenance_message} onChange={(e) => set('maintenance_message', e.target.value)} /></div>
            )}
          </Card>
          <Card>
            <h2 className="mb-4 font-display text-xl">Homepage content</h2>
            <div className="grid gap-4">
              {textFields.map(({ key, label, long }) => (
                <div key={key}>
                  <label className="label">{label}</label>
                  {long ? (
                    <textarea rows={3} className="input" value={String(form[key])} onChange={(e) => set(key, e.target.value as never)} />
                  ) : (
                    <input className="input" value={String(form[key])} onChange={(e) => set(key, e.target.value as never)} />
                  )}
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <h2 className="mb-4 font-display text-xl">Contact and delivery</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {contactFields.map(({ key, label }) => (
                <div key={key}><label className="label">{label}</label><input className="input" value={String(form[key])} onChange={(e) => set(key, e.target.value as never)} /></div>
              ))}
              <div><label className="label">Delivery fee (Rs.)</label><input inputMode="decimal" className="input" value={form.shipping_fee} onChange={(e) => set('shipping_fee', e.target.value as never)} /></div>
              <div><label className="label">Free delivery over (Rs.)</label><input inputMode="decimal" className="input" value={form.free_shipping_over} onChange={(e) => set('free_shipping_over', e.target.value as never)} /></div>
            </div>
          </Card>
        </div>
        <Card className="h-fit">
          <h2 className="mb-4 font-display text-xl">Hero image</h2>
          <ImageUpload value={form.hero_image_url} onChange={(url) => set('hero_image_url', url)} aspect="aspect-[4/3]" />
          <p className="mt-3 text-xs text-leaf-900/50">Shown full-screen at the top of the homepage. Wide landscape photos work best.</p>
        </Card>
      </div>
    </form>
  );
}
