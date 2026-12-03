import { ArrowDown, ShieldCheck, Sprout, Truck } from 'lucide-react';
import type { SiteSettings } from '@/lib/supabase';

export default function Hero({ settings }: { settings: SiteSettings }) {
  return (
    <section id="top" className="relative flex min-h-[100svh] items-end overflow-hidden bg-leaf-950">
      {settings.hero_image_url && (
        <img src={settings.hero_image_url} alt="" className="absolute inset-0 h-full w-full object-cover animate-ken-burns" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-leaf-950 via-leaf-950/50 to-leaf-950/30" />
      <div className="relative mx-auto w-full max-w-7xl px-6 pb-16 pt-40 md:pb-24">
        <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-cream-50/20 bg-cream-50/10 px-4 py-2 text-xs font-medium uppercase tracking-[.2em] text-honey-200 backdrop-blur animate-fade-up">
          <Sprout className="h-4 w-4" /> {settings.tagline}
        </p>
        <h1 className="max-w-4xl font-display text-5xl font-semibold text-cream-50 sm:text-6xl md:text-7xl lg:text-8xl animate-fade-up [animation-delay:120ms]">
          {settings.hero_title || settings.store_name}
        </h1>
        <p className="mt-6 max-w-xl text-lg text-cream-50/80 animate-fade-up [animation-delay:240ms]">{settings.hero_subtitle}</p>
        <div className="mt-10 flex flex-wrap items-center gap-4 animate-fade-up [animation-delay:360ms]">
          <a href="#shop" className="btn-honey px-8 py-4 text-base">
            Shop the harvest <ArrowDown className="h-4 w-4" />
          </a>
          <a href="#story" className="btn border border-cream-50/30 px-8 py-4 text-base text-cream-50 hover:bg-cream-50/10">
            Meet our farmers
          </a>
        </div>
        <div className="mt-16 grid max-w-3xl grid-cols-1 gap-6 border-t border-cream-50/15 pt-8 text-cream-50/80 sm:grid-cols-3 animate-fade-up [animation-delay:480ms]">
          {[
            { icon: ShieldCheck, t: 'Certified organic', d: 'No pesticides, ever' },
            { icon: Sprout, t: '42 family farms', d: 'Across Ilam district' },
            { icon: Truck, t: 'Ships in 48 hours', d: 'All 77 districts' },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="flex items-center gap-3">
              <Icon className="h-6 w-6 shrink-0 text-honey-300" />
              <div>
                <p className="text-sm font-semibold text-cream-50">{t}</p>
                <p className="text-xs">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
