import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/ContactForm";
import { FaqAccordion } from "@/components/FaqAccordion";

export const metadata: Metadata = {
  title: "Contact & FAQ",
  description:
    "Reach Luxx Botanicals in Westlands, Nairobi for chilled delivery inquiries, zero-proof event curation, and frequently asked questions.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-14">
      <div className="border-b border-gold/20 pb-8">
        <p className="text-xs font-medium uppercase tracking-[0.22em] text-soft-grey">
          Nairobi Concierge
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-cream sm:text-5xl">
          Contact &amp; Frequently Asked Questions
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-soft-grey">
          Questions about zero-proof bottle pairings, same-day Nairobi delivery, or
          curated event menus? Send a note directly to our Westlands team.
        </p>
      </div>

      {/* Form + Concierge Details */}
      <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ContactForm />
        </div>

        <aside className="space-y-6 lg:col-span-5">
          <div className="glass-surface rounded-2xl p-6 sm:p-8">
            <h2 className="font-display text-2xl font-semibold text-cream">
              Tasting Room &amp; Dispatch
            </h2>
            <dl className="mt-6 space-y-5 text-sm">
              <div className="flex items-start gap-3.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <div>
                  <dt className="text-xs uppercase tracking-wider text-soft-grey">
                    Location
                  </dt>
                  <dd className="mt-1 text-cream">
                    Ring Road Westlands, Nairobi, Kenya
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <div>
                  <dt className="text-xs uppercase tracking-wider text-soft-grey">
                    Telephone
                  </dt>
                  <dd className="mt-1 text-cream tabular-nums">+254 712 345 678</dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <div>
                  <dt className="text-xs uppercase tracking-wider text-soft-grey">
                    Email
                  </dt>
                  <dd className="mt-1 text-cream">concierge@luxxbotanicals.com</dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <div>
                  <dt className="text-xs uppercase tracking-wider text-soft-grey">
                    Dispatch Hours
                  </dt>
                  <dd className="mt-1 text-cream">Monday – Sunday, 09:00 – 21:00 EAT</dd>
                </div>
              </div>
            </dl>
          </div>

          <div className="glass-surface rounded-2xl p-6 sm:p-8">
            <h3 className="font-display text-xl font-semibold text-cream">
              Chilled Nairobi Delivery
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-soft-grey">
              Orders over <span className="text-cream font-medium tabular-nums">KES 3,500</span>{" "}
              enjoy complimentary chilled delivery across Nairobi. Standard delivery is{" "}
              <span className="text-cream font-medium tabular-nums">KES 250</span>, payable
              on arrival.
            </p>
          </div>
        </aside>
      </div>

      {/* FAQ Accordion */}
      <section id="faq" className="mt-20">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-soft-grey">
            Cellar Notes
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-cream sm:text-4xl">
            Frequently Asked Questions
          </h2>
        </div>

        <FaqAccordion />
      </section>
    </div>
  );
}
