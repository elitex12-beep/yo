import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase, type SiteSettings } from '@/lib/supabase';
import Storefront from '@/store/Storefront';
import AdminApp from '@/admin/AdminApp';

const isAdminRoute = () => window.location.hash.startsWith('#/admin');

function App() {
  const [admin, setAdmin] = useState(isAdminRoute);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [error, setError] = useState('');

  const loadSettings = useCallback(async () => {
    const { data, error: err } = await supabase.from('site_settings').select('*').eq('id', 1).maybeSingle();
    if (err || !data) {
      setError('The store could not be loaded. Please refresh the page.');
      return;
    }
    setSettings(data as SiteSettings);
  }, []);

  useEffect(() => {
    loadSettings();
    const onHash = () => setAdmin(isAdminRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [loadSettings]);

  if (error) return <div className="grid min-h-screen place-items-center p-6 text-clay-700">{error}</div>;
  if (!settings) {
    return (
      <div className="grid min-h-screen place-items-center bg-cream-50">
        <Loader2 className="h-8 w-8 animate-spin text-leaf-600" />
      </div>
    );
  }

  return admin ? <AdminApp settings={settings} onSettingsSaved={setSettings} /> : <Storefront settings={settings} />;
}

export default App;
