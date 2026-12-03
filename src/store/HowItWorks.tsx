import { Leaf, PackageCheck, ShoppingBasket, Sprout, Truck } from 'lucide-react';
import { useReveal } from '@/hooks/useReveal';

const steps = [
  { icon: Sprout, title: 'Grown by families', text: 'Small farms across Ilam grow tea, cardamom and honey without chemicals, at up to 2,000 m.' },
  { icon: Leaf, title: 'Harvested to order', text: 'We pick and pack in small batches every week, so nothing sits in a warehouse.' },
  { icon: ShoppingBasket, title: 'You order online', text: 'Choose your favourites, pay cash on delivery. Prices are always verified by our server.' },
  { icon: Truck, title: 'Delivered in days', text: 'Sealed fresh and shipped from Ilam Bazaar to all 77 districts within 2 to 5 days.' },
];

const words = ['Orthodox Tea', 'Wild Honey', 'Black Cardamom', 'Akabare Chili', 'Hill Kiwi', 'Spring Green Tea', 'Raw Honeycomb', 'Masala'];

export default function HowItWorks() {
  const ref = useReveal<HTMLDivElement>();
  return (
    <>
      <div className="overflow-hidden border-y border-leaf-900/10 bg-leaf-900 py-5">
        <div className="flex w-max animate-marquee gap-12 whitespace-nowrap">
          {[...words, ...words].map((w, i) => (
            <span key={i} className="flex items-center gap-12 font-display text-2xl text-cream-50/90">
              {w} <PackageCheck className="h-5 w-5 text-honey-300" />
            </span>
          ))}
        </div>
      </div>
      <section id="how" className="bg-cream-100">
        <div ref={ref} className="reveal mx-auto max-w-7xl px-6 py-24 md:py-32">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-leaf-600">How our site works</p>
          <h2 className="mt-3 max-w-2xl font-display text-4xl md:text-5xl">From a hillside garden to your cup in four steps</h2>
          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <div
                key={title}
                className="group relative rounded-3xl border border-leaf-900/10 bg-cream-50 p-8 transition-all duration-500 hover:-translate-y-2 hover:border-leaf-600/30 hover:shadow-xl hover:shadow-leaf-900/5"
              >
                <span className="font-display text-6xl text-leaf-900/10 transition-colors duration-500 group-hover:text-honey-300">0{i + 1}</span>
                <Icon className="mt-6 h-8 w-8 text-leaf-600" />
                <h3 className="mt-4 font-display text-xl">{title}</h3>
                <p className="mt-2 text-sm text-leaf-900/70">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
