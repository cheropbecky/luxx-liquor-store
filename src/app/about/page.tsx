import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Discover the story behind Luxx Botanicals—crafting refined, 100% zero-proof non-alcoholic beverages rooted in East African botanicals and Kenyan hospitality.",
};

const PILLARS = [
  {
    number: "01",
    title: "East African Botanical Sourcing",
    body: "From Mount Kenya silver-tip white tea and Kirinyaga AA coffee to sun-dried hibiscus and coastal tamarind, every pour celebrates regional harvests without artificial flavorings.",
  },
  {
    number: "02",
    title: "Zero-Proof Complexity",
    body: "Choosing not to drink alcohol should never mean settling for overly sweet soda. We build structure with bitter roots, toasted spices, cold-pressed acidity, and fine carbonation.",
  },
  {
    number: "03",
    title: "Unhurried Nairobi Hospitality",
    body: "Dispatched chilled from Westlands in insulated carriers, each order arrives table-ready—whether for an intimate dinner, milestone toast, or quiet evening ritual.",
  },
];

export default function AboutPage() {
  return (
    <div className="flex flex-col">
      {/* Editorial Header */}
      <section className="mx-auto w-full max-w-7xl px-6 py-16 sm:py-24">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-soft-grey">
              Our House · Nairobi, Kenya
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-tight text-cream sm:text-6xl text-balance">
              Crafted for the ritual, without the proof
            </h1>
            <p className="mt-6 text-base leading-relaxed text-cream/90">
              Luxx began in Nairobi with a simple observation: evenings worth remembering
              deserve remarkable glassware, layered aromatics, and thoughtful hospitality—not
              an afterthought on the drinks menu.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-soft-grey">
              Today, Luxx curates small-batch botanical elixirs, sparkling aperitif tonics,
              cold-pressed tropical nectars, and single-origin highland teas and cold brews—every
              bottle strictly 0.0% ABV and selected for depth on the palate.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream"
              >
                <span>Explore the Cellar</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full border border-gold/40 px-7 py-3.5 text-xs font-medium uppercase tracking-wider text-cream transition-colors hover:border-gold"
              >
                Speak with Concierge
              </Link>
            </div>
          </div>

          <div className="glass-surface overflow-hidden rounded-2xl p-3 lg:col-span-6">
            <div className="relative h-80 w-full overflow-hidden rounded-xl lg:h-full lg:min-h-[440px]">
              <Image
                src="/assets/categories/botanical-elixirs.jpg"
                alt="Luxx apothecary botanical elixir bottle with rosemary and hibiscus"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Three Pillars */}
      <section className="border-y border-gold/20 bg-warm-black/60 py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-soft-grey">
              What Guides Every Pour
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold text-cream sm:text-4xl">
              Three principles behind the cellar
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {PILLARS.map((pillar) => (
              <div key={pillar.number} className="glass-panel rounded-2xl p-7">
                <p className="font-display text-3xl font-semibold text-gold tabular-nums">
                  {pillar.number}.
                </p>
                <h3 className="mt-4 font-display text-2xl font-semibold text-cream">
                  {pillar.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-soft-grey">
                  {pillar.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tasting Invitation */}
      <section className="mx-auto w-full max-w-5xl px-6 py-20 text-center">
        <div className="glass-panel rounded-2xl px-8 py-14">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-soft-grey">
            Curated Hosting &amp; Gifting
          </p>
          <h2 className="mt-3 font-display text-3xl font-semibold text-cream sm:text-4xl text-balance">
            Hosting a dinner or zero-proof celebration in Nairobi?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-soft-grey">
            Reach out to our Westlands concierge for custom bottle pairings, tasting
            flights, and scheduled chilled delivery across the city.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/contact"
              className="rounded-full bg-gold px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-cream"
            >
              Contact Concierge
            </Link>
            <Link
              href="/shop"
              className="rounded-full border border-gold/40 px-7 py-3.5 text-xs font-medium uppercase tracking-wider text-cream transition-colors hover:border-gold"
            >
              Browse Bottles
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
