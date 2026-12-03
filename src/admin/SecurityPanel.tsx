import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Ban, Bot, Gauge, Loader2, Lock, ShieldCheck, ShieldOff, Trash2 } from 'lucide-react';
import { supabase, updateSettings, type BlockedIp, type SecurityEvent, type SiteSettings } from '@/lib/supabase';
import { formatDate } from '@/lib/format';
import { Card, PageHeader } from '@/admin/ui';

type Props = { settings: SiteSettings; onSaved: (s: SiteSettings) => void };

const eventMeta: Record<string, { label: string; tone: string; icon: typeof Bot }> = {
  bot_detected: { label: 'Bot detected', tone: 'bg-honey-100 text-honey-800', icon: Bot },
  firewall_block: { label: 'Firewall block', tone: 'bg-clay-100 text-clay-700', icon: Ban },
  rate_limited: { label: 'Rate limited', tone: 'bg-sky-100 text-sky-800', icon: Gauge },
};

const protections = [
  { icon: Lock, title: 'Server-verified checkout', text: 'Prices, stock and totals are recalculated on the server. Tampered carts are rejected.' },
  { icon: Gauge, title: 'Per-network rate limiting', text: 'Each network can only place a limited number of orders per time window.' },
  { icon: Bot, title: 'Bot trap', text: 'A hidden checkout field catches automated scripts that fill every input.' },
  { icon: Ban, title: 'IP firewall', text: 'Block any network address from ordering. Blocks take effect instantly.' },
  { icon: ShieldCheck, title: 'Locked-down data', text: 'Only admins can read orders or change products. Admin sign-in pauses after 5 failed tries.' },
];

const IP_RE = /^[0-9a-fA-F.:]{3,45}$/;

export default function SecurityPanel({ settings, onSaved }: Props) {
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [blocked, setBlocked] = useState<BlockedIp[]>([]);
  const [error, setError] = useState('');
  const [limit, setLimit] = useState(String(settings.order_rate_limit));
  const [windowMin, setWindowMin] = useState(String(settings.rate_window_minutes));
  const [savingLimit, setSavingLimit] = useState(false);
  const [ip, setIp] = useState('');
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    const [e, b] = await Promise.all([
      supabase.from('security_events').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('blocked_ips').select('*').order('created_at', { ascending: false }),
    ]);
    if (e.error || b.error) return setError('Could not load security data.');
    setEvents(e.data as SecurityEvent[]);
    setBlocked(b.data as BlockedIp[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const saveLimits = async (e: FormEvent) => {
    e.preventDefault();
    const l = Number(limit);
    const w = Number(windowMin);
    if (!Number.isInteger(l) || l < 1 || l > 1000 || !Number.isInteger(w) || w < 1 || w > 1440) {
      return setError('Orders must be 1 to 1000 and the window 1 to 1440 minutes.');
    }
    setSavingLimit(true);
    try {
      onSaved(await updateSettings({ order_rate_limit: l, rate_window_minutes: w }));
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setSavingLimit(false);
    }
  };

  const block = async (address: string, why: string) => {
    const value = address.trim();
    if (!IP_RE.test(value)) return setError('Enter a valid IP address.');
    const { error: err } = await supabase.from('blocked_ips').insert({ ip: value, reason: why.trim() });
    if (err) return setError(err.code === '23505' ? 'That address is already blocked.' : 'Could not block the address.');
    setIp('');
    setReason('');
    setError('');
    load();
  };

  const unblock = async (id: string) => {
    const { error: err } = await supabase.from('blocked_ips').delete().eq('id', id);
    if (err) return setError('Could not remove the block.');
    setBlocked((list) => list.filter((b) => b.id !== id));
  };

  const clearLog = async () => {
    const { error: err } = await supabase.from('security_events').delete().gte('id', 0);
    if (err) return setError('Could not clear the log.');
    setEvents([]);
  };

  const blockedSet = new Set(blocked.map((b) => b.ip));

  return (
    <>
      <PageHeader title="Security" subtitle="Firewall, rate limiting and bot protection for your store." />
      {error && <p className="mb-4 rounded-xl bg-clay-50 p-3 text-sm text-clay-700">{error}</p>}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {protections.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-3xl border border-leaf-900/10 bg-white p-5">
            <div className="flex items-center justify-between">
              <Icon className="h-5 w-5 text-leaf-600" />
              <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-leaf-600"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-leaf-500" />Active</span>
            </div>
            <p className="mt-3 font-semibold">{title}</p>
            <p className="mt-1 text-xs text-leaf-900/60">{text}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6">
          <Card>
            <h2 className="font-display text-xl">Order rate limit</h2>
            <p className="mt-1 text-sm text-leaf-900/60">Maximum orders one network can place in a time window.</p>
            <form onSubmit={saveLimits} className="mt-4 grid grid-cols-2 gap-3">
              <div><label className="label">Orders</label><input inputMode="numeric" className="input" value={limit} onChange={(e) => setLimit(e.target.value)} /></div>
              <div><label className="label">Per minutes</label><input inputMode="numeric" className="input" value={windowMin} onChange={(e) => setWindowMin(e.target.value)} /></div>
              <button disabled={savingLimit} className="btn-primary col-span-2">{savingLimit && <Loader2 className="h-4 w-4 animate-spin" />} Save limit</button>
            </form>
          </Card>
          <Card>
            <h2 className="font-display text-xl">Firewall</h2>
            <p className="mt-1 text-sm text-leaf-900/60">Blocked addresses cannot place orders.</p>
            <form onSubmit={(e) => { e.preventDefault(); block(ip, reason); }} className="mt-4 grid gap-3">
              <input className="input" placeholder="IP address, e.g. 203.0.113.7" value={ip} onChange={(e) => setIp(e.target.value)} />
              <input className="input" placeholder="Reason (optional)" maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
              <button className="btn bg-clay-600 text-white hover:bg-clay-700"><Ban className="h-4 w-4" /> Block address</button>
            </form>
            <ul className="mt-4 divide-y divide-leaf-900/10">
              {blocked.length === 0 && <li className="py-4 text-center text-sm text-leaf-900/50">No blocked addresses.</li>}
              {blocked.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0"><p className="font-mono">{b.ip}</p>{b.reason && <p className="truncate text-xs text-leaf-900/50">{b.reason}</p>}</div>
                  <button onClick={() => unblock(b.id)} title="Unblock" className="rounded-lg p-2 text-leaf-900/50 transition hover:bg-leaf-900/5 hover:text-leaf-900"><ShieldOff className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <Card className="xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl">Threat log</h2>
            {events.length > 0 && <button onClick={clearLog} className="flex items-center gap-1 text-sm text-leaf-900/60 hover:text-clay-600"><Trash2 className="h-4 w-4" /> Clear log</button>}
          </div>
          {events.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-center">
              <ShieldCheck className="h-10 w-10 text-leaf-500" />
              <p className="mt-3 font-medium">All quiet</p>
              <p className="text-sm text-leaf-900/50">No suspicious activity has been recorded.</p>
            </div>
          ) : (
            <ul className="divide-y divide-leaf-900/10">
              {events.map((ev) => {
                const meta = eventMeta[ev.event_type] ?? { label: ev.event_type, tone: 'bg-leaf-900/5 text-leaf-900', icon: ShieldCheck };
                const Icon = meta.icon;
                return (
                  <li key={ev.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                    <span className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${meta.tone}`}><Icon className="h-3 w-3" />{meta.label}</span>
                    <span className="font-mono text-xs">{ev.ip}</span>
                    <span className="flex-1 text-leaf-900/60">{ev.detail}</span>
                    <span className="text-xs text-leaf-900/40">{formatDate(ev.created_at)}</span>
                    {!blockedSet.has(ev.ip) && IP_RE.test(ev.ip) && (
                      <button onClick={() => block(ev.ip, `From threat log: ${meta.label}`)} className="rounded-full border border-clay-200 px-3 py-1 text-xs font-medium text-clay-700 transition hover:bg-clay-50">Block</button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
