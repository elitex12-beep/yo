import { useEffect, useState } from 'react';
import { Leaf, ShoppingBag } from 'lucide-react';
import type { SiteSettings } from '@/lib/supabase';

type Props = { settings: SiteSettings; cartCount: number; onCart: () => void };

const links = [
  { href: '#shop', label: 'Shop' },
  { href: '#how', label: 'How it works' },
  { href: '#story', label: 'Our story' },
  { href: '#contact', label: 'Contact' },
];

export default function Header({ settings, cartCount, onCart }: Props) {
  const [solid, setSolid] = useState(false);
  const [bump, setBump] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!cartCount) return;
    setBump(true);
    const t = setTimeout(() => setBump(false), 400);
    return () => clearTimeout(t);
  }, [cartCount]);

  return (
    <header className="fixed inset-x-0 top-0 z-40">
      {settings.announcement && (
        <div className="bg-leaf-950 py-2 text-center text-xs font-medium tracking-wide text-honey-200">{settings.announcement}</div>
      )}
      <div className={`transition-all duration-500 ${solid ? 'bg-cream-50/90 shadow-sm backdrop-blur-md' : 'bg-transparent'}`}>
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <a href="#top" className={`flex items-center gap-2 transition-colors ${solid ? 'text-leaf-900' : 'text-cream-50'}`}>
            <span className={`grid h-9 w-9 place-items-center rounded-full transition-colors ${solid ? 'bg-leaf-800 text-honey-300' : 'bg-cream-50/15 text-honey-300 backdrop-blur'}`}>
              <Leaf className="h-5 w-5" />
            </span>
            <span className="font-display text-xl font-semibold">{settings.store_name}</span>
          </a>
          <div className="hidden items-center gap-8 md:flex">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className={`group relative text-sm font-medium transition-colors ${solid ? 'text-leaf-900/80 hover:text-leaf-900' : 'text-cream-50/85 hover:text-cream-50'}`}
              >
                {l.label}
                <span className="absolute -bottom-1 left-0 h-px w-0 bg-current transition-all duration-300 group-hover:w-full" />
              </a>
            ))}
          </div>
          <button
            onClick={onCart}
            className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
              solid ? 'bg-leaf-800 text-cream-50 hover:bg-leaf-900' : 'bg-cream-50 text-leaf-900 hover:bg-white'
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            <span className={`grid h-5 min-w-5 place-items-center rounded-full bg-honey-400 px-1 text-[11px] text-leaf-950 ${bump ? 'animate-bump' : ''}`}>
              {cartCount}
            </span>
          </button>
        </nav>
      </div>
    </header>
  );
}
