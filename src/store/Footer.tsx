import { Globe, Leaf, Mail, MapPin, Phone } from 'lucide-react';
import type { SiteSettings } from '@/lib/supabase';

const domains = [
  { host: 'www.ilamorganic.com', note: 'International store' },
  { host: 'www.ilamorganic.com.np', note: 'Nepal store' },
  { host: 'ilamorganic.site', note: 'Wholesale and partners' },
];

export default function Footer({ settings }: { settings: SiteSettings }) {
  return (
    <footer id="contact" className="bg-leaf-950 text-cream-50/80">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-20 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 text-cream-50">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-leaf-800 text-honey-300"><Leaf className="h-5 w-5" /></span>
            <span className="font-display text-2xl">{settings.store_name}</span>
          </div>
          <p className="mt-4 max-w-sm text-sm">{settings.tagline}. Organic produce grown by family farms and shipped fresh from eastern Nepal.</p>
          <div className="mt-8 space-y-3 text-sm">
            {settings.address && <p className="flex items-center gap-3"><MapPin className="h-4 w-4 text-honey-300" />{settings.address}</p>}
            {settings.contact_phone && <p className="flex items-center gap-3"><Phone className="h-4 w-4 text-honey-300" />{settings.contact_phone}</p>}
            {settings.contact_email && (
              <a href={`mailto:${settings.contact_email}`} className="flex items-center gap-3 transition hover:text-cream-50">
                <Mail className="h-4 w-4 text-honey-300" />{settings.contact_email}
              </a>
            )}
          </div>
        </div>
        <div className="md:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-honey-300">Find us online</p>
          <ul className="mt-6 space-y-4">
            {domains.map((d) => (
              <li key={d.host} className="flex items-center gap-3">
                <Globe className="h-4 w-4 text-honey-300" />
                <span className="text-cream-50">{d.host}</span>
                <span className="text-xs text-cream-50/50">{d.note}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-cream-50/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-6 text-xs text-cream-50/50 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} {settings.store_name}. All rights reserved.</p>
          <a href="#/admin" className="transition hover:text-cream-50">Store admin</a>
        </div>
      </div>
    </footer>
  );
}
