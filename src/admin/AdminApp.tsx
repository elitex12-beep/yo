import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { ExternalLink, LayoutDashboard, Leaf, Loader2, LogOut, Package, Settings, Shield, ShoppingCart, type LucideIcon } from 'lucide-react';
import { supabase, type SiteSettings } from '@/lib/supabase';
import AdminAuth from '@/admin/AdminAuth';
import Overview from '@/admin/Overview';
import ProductsPanel from '@/admin/ProductsPanel';
import OrdersPanel from '@/admin/OrdersPanel';
import SettingsPanel from '@/admin/SettingsPanel';
import SecurityPanel from '@/admin/SecurityPanel';

export type Tab = 'overview' | 'products' | 'orders' | 'settings' | 'security';

const tabs: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'settings', label: 'Site settings', icon: Settings },
  { id: 'security', label: 'Security', icon: Shield },
];

type Props = { settings: SiteSettings; onSettingsSaved: (s: SiteSettings) => void };

export default function AdminApp({ settings, onSettingsSaved }: Props) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>('overview');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setIsAdmin(null);
      return;
    }
    (async () => {
      const { data, error } = await supabase.rpc('claim_admin');
      setIsAdmin(!error && Boolean(data));
    })();
  }, [session]);

  if (session === undefined || (session && isAdmin === null)) {
    return <div className="grid min-h-screen place-items-center"><Loader2 className="h-8 w-8 animate-spin text-leaf-600" /></div>;
  }
  if (!session) return <AdminAuth />;
  if (!isAdmin) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <Shield className="mx-auto h-12 w-12 text-clay-500" />
          <h1 className="mt-4 font-display text-3xl">No admin access</h1>
          <p className="mt-2 text-leaf-900/60">{session.user.email} is not an administrator of this store.</p>
          <button onClick={() => supabase.auth.signOut()} className="btn-primary mt-6">Sign out</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-100 lg:flex">
      <aside className="bg-leaf-950 text-cream-50/80 lg:fixed lg:inset-y-0 lg:w-64">
        <div className="flex items-center justify-between px-6 py-5 lg:block">
          <div className="flex items-center gap-2 text-cream-50">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-leaf-800 text-honey-300"><Leaf className="h-5 w-5" /></span>
            <div>
              <p className="font-display text-lg leading-tight">{settings.store_name}</p>
              <p className="text-[11px] uppercase tracking-wider text-honey-300">Admin</p>
            </div>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:mt-6 lg:flex-col lg:pb-0">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
                tab === id ? 'bg-cream-50 text-leaf-950' : 'hover:bg-cream-50/10 hover:text-cream-50'
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </nav>
        <div className="hidden space-y-1 px-3 lg:absolute lg:bottom-6 lg:block lg:w-full">
          <a href="#" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm hover:bg-cream-50/10 hover:text-cream-50"><ExternalLink className="h-4 w-4" /> View store</a>
          <button onClick={() => supabase.auth.signOut()} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm hover:bg-cream-50/10 hover:text-cream-50"><LogOut className="h-4 w-4" /> Sign out</button>
          <p className="truncate px-4 pt-2 text-xs text-cream-50/40">{session.user.email}</p>
        </div>
      </aside>
      <main className="flex-1 p-6 lg:ml-64 lg:p-10">
        <div className="mb-6 flex justify-end gap-2 lg:hidden">
          <a href="#" className="btn-ghost px-4 py-2">View store</a>
          <button onClick={() => supabase.auth.signOut()} className="btn-ghost px-4 py-2">Sign out</button>
        </div>
        <div key={tab} className="animate-fade-in">
          {tab === 'overview' && <Overview onNavigate={setTab} />}
          {tab === 'products' && <ProductsPanel />}
          {tab === 'orders' && <OrdersPanel />}
          {tab === 'settings' && <SettingsPanel settings={settings} onSaved={onSettingsSaved} />}
          {tab === 'security' && <SecurityPanel settings={settings} onSaved={onSettingsSaved} />}
        </div>
      </main>
    </div>
  );
}
