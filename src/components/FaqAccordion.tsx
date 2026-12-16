"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "zero-abv",
    question: "Are all Luxx beverages strictly 0.0% alcohol?",
    answer:
      "Yes. Every bottle in our cellar—including our oak-rested botanical reserves, aperitif spritzes, and fermented cold teas—is strictly 0.0% ABV and completely non-alcoholic.",
  },
  {
    id: "delivery-areas",
    question: "Where and how quickly do you deliver in Nairobi?",
    answer:
      "We dispatch daily from Westlands between 09:00 and 21:00 EAT across Westlands, Kilimani, Lavington, Karen, Kileleshwa, Riverside, Gigiri, and Runda. Orders placed before 18:00 typically arrive chilled within 60–90 minutes.",
  },
  {
    id: "delivery-fees",
    question: "How do delivery fees and Pay on Delivery work?",
    answer:
      "Standard Nairobi delivery is KES 250, and orders of KES 3,500 or more qualify for complimentary delivery. You settle directly with our courier on arrival via cash or mobile transfer—no card information is collected online.",
  },
  {
    id: "storage-chilling",
    question: "How should I store botanical elixirs and cold-pressed juices?",
    answer:
      "Cold-pressed juices and highland cold teas should remain refrigerated at 2–4°C and enjoyed within 4–5 days of opening. Botanical elixirs and mocktail cordials keep sealed in a cool dark cabinet and stay vibrant for up to 6 weeks refrigerated once opened.",
  },
  {
    id: "events-gifting",
    question: "Do you curate zero-proof menus for dinners and corporate events?",
    answer:
      "Yes. Use the concierge form on this page with your guest count, date, and flavor preferences—we assemble chilled tasting flights, mocktail mixer kits, and glassware pairing notes.",
  },
];

export function FaqAccordion() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

  function toggleItem(id: string) {
    setOpenId((current) => (current === id ? null : id));
  }

  return (
    <div className="divide-y divide-gold/20 rounded-2xl border border-gold/25 bg-warm-black/70 backdrop-blur-md">
      {FAQ_ITEMS.map((item) => {
        const isOpen = openId === item.id;
        const panelId = `faq-panel-${item.id}`;
        const buttonId = `faq-button-${item.id}`;

        return (
          <div key={item.id}>
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleItem(item.id)}
                className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-charcoal/50"
              >
                <span className="font-display text-xl font-semibold text-cream sm:text-2xl">
                  {item.question}
                </span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-gold transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="px-6 pb-5 text-sm leading-relaxed text-soft-grey"
            >
              {item.answer}
            </div>
          </div>
        );
      })}
    </div>
  );
}
