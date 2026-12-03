import { useReveal } from '@/hooks/useReveal';

const stats = [
  { n: '1,800 m', l: 'Average garden altitude' },
  { n: '42', l: 'Partner family farms' },
  { n: '100%', l: 'Certified organic' },
];

export default function Story() {
  const ref = useReveal<HTMLDivElement>();
  return (
    <section id="story" className="mx-auto max-w-7xl px-6 py-24 md:py-32">
      <div ref={ref} className="reveal grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div className="relative">
          <img
            src="https://images.pexels.com/photos/34744752/pexels-photo-34744752.jpeg?auto=compress&cs=tinysrgb&w=1200"
            alt="Tea pickers on the green hills"
            className="aspect-[4/5] w-full rounded-[2rem] object-cover"
          />
          <div className="absolute -bottom-6 -right-4 rounded-3xl bg-honey-400 p-6 shadow-xl md:-right-8">
            <p className="font-display text-4xl text-leaf-950">Since 1998</p>
            <p className="text-sm text-leaf-950/70">Farming the Mai valley</p>
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-leaf-600">Our story</p>
          <h2 className="mt-3 font-display text-4xl md:text-5xl">Mist, clay soil and patient hands.</h2>
          <p className="mt-6 text-lg text-leaf-900/75">
            Ilam sits in the far east of Nepal, where Himalayan clouds settle over terraced tea gardens every morning. We started as a single
            family garden and now work with dozens of growers who share one rule: nothing synthetic touches the soil.
          </p>
          <p className="mt-4 text-leaf-900/75">
            Every product you buy pays farmers above fair-trade rates and funds our seed bank for native cardamom and chili varieties.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-6 border-t border-leaf-900/10 pt-8">
            {stats.map((s) => (
              <div key={s.l}>
                <p className="font-display text-3xl text-leaf-700">{s.n}</p>
                <p className="mt-1 text-xs text-leaf-900/60">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
