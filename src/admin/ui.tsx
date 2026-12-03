import { useRef, useState, type ReactNode } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { uploadImage } from '@/lib/supabase';

export function PageHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-3xl md:text-4xl">{title}</h1>
        <p className="mt-1 text-sm text-leaf-900/60">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl border border-leaf-900/10 bg-white p-6 ${className}`}>{children}</div>;
}

type UploadProps = { value: string; onChange: (url: string) => void; aspect?: string };

export function ImageUpload({ value, onChange, aspect = 'aspect-square' }: UploadProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      onChange(await uploadImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files[0]);
        }}
        className={`group relative w-full overflow-hidden rounded-2xl border-2 border-dashed border-leaf-900/15 bg-cream-100 transition hover:border-leaf-600 ${aspect}`}
      >
        {value && <img src={value} alt="" className="absolute inset-0 h-full w-full object-cover" />}
        <span className={`absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm font-medium transition ${value ? 'bg-leaf-950/50 text-cream-50 opacity-0 group-hover:opacity-100' : 'text-leaf-900/60'}`}>
          {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
          {busy ? 'Uploading...' : value ? 'Replace image' : 'Click or drop an image'}
        </span>
      </button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {error && <p className="mt-2 text-xs text-clay-600">{error}</p>}
      <input type="url" value={value} onChange={(e) => onChange(e.target.value)} placeholder="or paste an image link" className="input mt-2 py-2 text-xs" />
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition-colors ${checked ? 'bg-leaf-600' : 'bg-leaf-900/20'}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
      {label}
    </label>
  );
}
