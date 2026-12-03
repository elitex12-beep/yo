import { useEffect, useState, type FormEvent } from 'react';
import { Leaf, Loader2, ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';

const MAX_ATTEMPTS = 5;
const LOCK_MS = 60_000;

export default function AdminAuth() {
  const [hasAdmin, setHasAdmin] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fails, setFails] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    supabase.rpc('admin_exists').then(({ data, error: err }) => setHasAdmin(err ? true : Boolean(data)));
  }, []);

  useEffect(() => {
    if (lockedUntil <= now) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [lockedUntil, now]);

  const locked = lockedUntil > now;
  const setup = hasAdmin === false;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (locked) return;
    setBusy(true);
    setError('');
    const { error: err } = setup
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (!err) return;
    if (setup) {
      setError(err.message.toLowerCase().includes('registered') ? 'That email is already registered. Try signing in.' : err.message);
      return;
    }
    const next = fails + 1;
    setFails(next);
    if (next >= MAX_ATTEMPTS) {
      setLockedUntil(Date.now() + LOCK_MS);
      setNow(Date.now());
      setFails(0);
      setError('Too many failed attempts. Sign-in is paused for one minute.');
    } else {
      setError('Incorrect email or password.');
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-leaf-950 lg:block">
        <img src="https://images.pexels.com/photos/39298502/pexels-photo-39298502.jpeg?auto=compress&cs=tinysrgb&w=1400" alt="" className="h-full w-full object-cover opacity-60 animate-ken-burns" />
        <div className="absolute inset-0 bg-gradient-to-t from-leaf-950 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-cream-50">
          <ShieldCheck className="h-8 w-8 text-honey-300" />
          <p className="mt-4 font-display text-4xl">Store control centre</p>
          <p className="mt-2 max-w-md text-cream-50/70">Manage products, images, orders, site content and the security firewall from one place.</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm animate-fade-up">
          <a href="#" className="flex items-center gap-2 text-leaf-900">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-leaf-800 text-honey-300"><Leaf className="h-5 w-5" /></span>
            <span className="font-display text-xl">Ilam Organic</span>
          </a>
          <h1 className="mt-10 font-display text-3xl">{setup ? 'Create the owner account' : 'Admin sign in'}</h1>
          <p className="mt-2 text-sm text-leaf-900/60">
            {setup ? 'No admin exists yet. The first account created here becomes the store owner.' : 'Only authorised staff can access this area.'}
          </p>
          <div className="mt-8 space-y-4">
            <div><label className="label">Email</label><input required type="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div>
              <label className="label">Password</label>
              <input required type="password" minLength={setup ? 8 : 1} autoComplete={setup ? 'new-password' : 'current-password'} className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
              {setup && <p className="mt-2 text-xs text-leaf-900/50">At least 8 characters.</p>}
            </div>
          </div>
          {error && <p className="mt-4 rounded-xl bg-clay-50 p-3 text-sm text-clay-700 animate-fade-in">{error}</p>}
          <button disabled={busy || locked || hasAdmin === null} className="btn-primary mt-6 w-full py-4">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {locked ? `Try again in ${Math.ceil((lockedUntil - now) / 1000)}s` : setup ? 'Create owner account' : 'Sign in'}
          </button>
          <a href="#" className="mt-6 block text-center text-sm text-leaf-900/60 hover:text-leaf-900">Back to the store</a>
        </form>
      </div>
    </div>
  );
}
