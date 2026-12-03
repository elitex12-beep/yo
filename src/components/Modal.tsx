import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

type Props = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  variant?: 'center' | 'drawer';
  width?: string;
  title?: string;
};

export default function Modal({ open, onClose, children, variant = 'center', width = 'max-w-2xl', title }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  const panel =
    variant === 'drawer'
      ? `absolute right-0 top-0 h-full w-full ${width} bg-cream-50 shadow-2xl animate-slide-in flex flex-col`
      : `relative w-full ${width} max-h-[92vh] overflow-y-auto rounded-3xl bg-cream-50 shadow-2xl animate-scale-in`;

  return (
    <div className={`fixed inset-0 z-50 ${variant === 'center' ? 'flex items-center justify-center p-4' : ''}`} role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-leaf-950/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className={panel}>
        {title ? (
          <div className="flex items-center justify-between border-b border-leaf-900/10 px-6 py-5">
            <h2 className="font-display text-2xl">{title}</h2>
            <button onClick={onClose} className="rounded-full p-2 transition hover:bg-leaf-900/5" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
        ) : (
          <button onClick={onClose} className="absolute right-4 top-4 z-10 rounded-full bg-white/90 p-2 shadow transition hover:bg-white" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
