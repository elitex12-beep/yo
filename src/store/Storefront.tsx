import { useCallback, useEffect, useState } from 'react';
import { Leaf } from 'lucide-react';
import { supabase, type Product, type SiteSettings } from '@/lib/supabase';
import { useCart } from '@/hooks/useCart';
import Header from '@/store/Header';
import Hero from '@/store/Hero';
import ProductGrid from '@/store/ProductGrid';
import HowItWorks from '@/store/HowItWorks';
import Story from '@/store/Story';
import Footer from '@/store/Footer';
import ProductModal from '@/store/ProductModal';
import CartDrawer from '@/store/CartDrawer';
import CheckoutModal from '@/store/CheckoutModal';

export default function Storefront({ settings }: { settings: SiteSettings }) {
  const cart = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const loadProducts = useCallback(async () => {
    const { data, error: err } = await supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('is_featured', { ascending: false })
      .order('created_at');
    setLoading(false);
    if (err || !data) {
      setError('We could not load the products right now. Please refresh the page.');
      return;
    }
    setProducts(data as Product[]);
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  if (settings.store_status === 'maintenance') {
    return (
      <div className="grid min-h-screen place-items-center bg-leaf-950 p-6 text-center text-cream-50">
        <div className="animate-fade-up">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-leaf-800 text-honey-300"><Leaf className="h-8 w-8" /></span>
          <h1 className="mt-8 font-display text-5xl">{settings.store_name}</h1>
          <p className="mx-auto mt-4 max-w-md text-cream-50/70">{settings.maintenance_message}</p>
          <a href="#/admin" className="mt-12 inline-block text-xs text-cream-50/40 hover:text-cream-50">Store admin</a>
        </div>
      </div>
    );
  }

  const add = (p: Product, qty = 1) => cart.add(p, qty);

  return (
    <div>
      <Header settings={settings} cartCount={cart.count} onCart={() => setCartOpen(true)} />
      <main>
        <Hero settings={settings} />
        <ProductGrid products={products} loading={loading} error={error} onOpen={setSelected} onAdd={(p) => add(p)} />
        <HowItWorks />
        <Story />
      </main>
      <Footer settings={settings} />
      <ProductModal key={selected?.id} product={selected} onClose={() => setSelected(null)} onAdd={add} />
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        settings={settings}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />
      <CheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} cart={cart} settings={settings} onPlaced={loadProducts} />
    </div>
  );
}
