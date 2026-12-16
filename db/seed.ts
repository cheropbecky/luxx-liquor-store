import dotenv from "dotenv";
import { Pool } from "pg";

dotenv.config({ path: ".env.local" });
dotenv.config();

interface SeedCategory {
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: number;
}

interface SeedProduct {
  category_slug: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  price_cents: number;
  stock_quantity: number;
  image_url: string;
  is_featured: boolean;
  volume_label: string;
}

const CATEGORIES: SeedCategory[] = [
  {
    name: "Botanical Elixirs",
    slug: "botanical-elixirs",
    description:
      "Small-batch zero-proof distillates infused with East African hibiscus, wild rosemary, and coastal citrus peel.",
    image_url: "/assets/categories/botanical-elixirs.jpg",
    sort_order: 1,
  },
  {
    name: "Sparkling & Tonics",
    slug: "sparkling-tonics",
    description:
      "Crisp, finely carbonated botanical tonics, zero-proof aperitif spritzes, and effervescent mineral blends.",
    image_url: "/assets/categories/sparkling-tonics.jpg",
    sort_order: 2,
  },
  {
    name: "Cold-Pressed Juices",
    slug: "cold-pressed-juices",
    description:
      "Unpasteurized, cold-pressed tropical nectars crafted from peak-harvest highland and coastal fruits.",
    image_url: "/assets/categories/cold-pressed.jpg",
    sort_order: 3,
  },
  {
    name: "Specialty Teas",
    slug: "specialty-teas",
    description:
      "Single-origin Kenyan highland white, purple, and oolong teas slow-steeped in cold mountain water.",
    image_url: "/assets/categories/specialty-tea.jpg",
    sort_order: 4,
  },
  {
    name: "Craft Cold Brew",
    slug: "craft-cold-brew",
    description:
      "Velvety single-estate AA Kirinyaga and Nyeri cold brew coffees infused with nitrogen or pure spring water.",
    image_url: "/assets/categories/craft-coffee.jpg",
    sort_order: 5,
  },
  {
    name: "Mocktail Mixers",
    slug: "mocktail-mixers",
    description:
      "Complex spiced cordials, smoked bitters, and artisanal syrups built for refined zero-proof hospitality.",
    image_url: "/assets/categories/mocktail-mixers.jpg",
    sort_order: 6,
  },
];

// Prices stored in integer minor units (KES cents: 1 KES = 100 cents)
const PRODUCTS: SeedProduct[] = [
  // Botanical Elixirs (4)
  {
    category_slug: "botanical-elixirs",
    name: "Hibiscus & Wild Rosemary Elixir",
    slug: "hibiscus-wild-rosemary-elixir",
    short_description: "Deep ruby botanical distillate with tart hibiscus calyx and aromatic rosemary.",
    description:
      "Slow-macerated over 72 hours using sun-dried hibiscus petals, highland rosemary, and crushed juniper. Designed to be poured neat over a clear ice sphere or lengthened with chilled tonic.",
    price_cents: 240000,
    stock_quantity: 28,
    image_url: "/assets/categories/botanical-elixirs.jpg",
    is_featured: true,
    volume_label: "500ml",
  },
  {
    category_slug: "botanical-elixirs",
    name: "Aurelia Zero-Proof Reserve",
    slug: "aurelia-zero-proof-reserve",
    short_description: "Dry oak-rested botanical reserve with vanilla bean, clove, and charred orange.",
    description:
      "Crafted for unhurried evening sipping, Aurelia balances toasted Kenyan oak notes with Madagascar vanilla, warm clove, and bitter Seville orange peel at 0.0% ABV.",
    price_cents: 285000,
    stock_quantity: 16,
    image_url: "/assets/beverages/zero-wine.avif",
    is_featured: true,
    volume_label: "750ml",
  },
  {
    category_slug: "botanical-elixirs",
    name: "Damask Rose & Fig Infusion",
    slug: "damask-rose-fig-infusion",
    short_description: "Floral rosewater distillate balanced with sun-ripened fig and white pepper.",
    description:
      "Delicate steam-distilled Damask rose petals layered over ripe black fig reduction and a gentle snap of pink peppercorn. Ideal as a dinner-table aperitif.",
    price_cents: 220000,
    stock_quantity: 22,
    image_url: "/assets/beverages/rose-elixir.avif",
    is_featured: false,
    volume_label: "500ml",
  },
  {
    category_slug: "botanical-elixirs",
    name: "Coastal Tamarind & Sea Salt",
    slug: "coastal-tamarind-sea-salt",
    short_description: "Tangy Swahili-coast tamarind distillate finished with Malindi sea salt.",
    description:
      "Inspired by Mombasa evenings, this savory-bright zero-proof spirit pairs tangy tamarind pods, crushed coriander seed, and a crisp mineral finish.",
    price_cents: 210000,
    stock_quantity: 19,
    image_url: "/assets/categories/botanical-elixirs.jpg",
    is_featured: false,
    volume_label: "500ml",
  },

  // Sparkling & Tonics (4)
  {
    category_slug: "sparkling-tonics",
    name: "Yuzu & Elderflower Tonic",
    slug: "yuzu-elderflower-tonic",
    short_description: "Bright Japanese yuzu zest and fragrant elderflower over fine champagne-style bubbles.",
    description:
      "Pressed yuzu peel meets hand-harvested elderflower blossom and natural quinine bark in a dry, lightly effervescent serve with zero artificial sweeteners.",
    price_cents: 45000,
    stock_quantity: 64,
    image_url: "/assets/categories/sparkling-tonics.jpg",
    is_featured: true,
    volume_label: "330ml",
  },
  {
    category_slug: "sparkling-tonics",
    name: "Amalfi Citrus Zero Spritz",
    slug: "amalfi-citrus-zero-spritz",
    short_description: "Bittersweet blood orange, gentian root, and sparkling spring water.",
    description:
      "An uplifting golden-hour aperitivo without the alcohol. Vibrant citrus oil gives way to a clean, bittersweet herbal finish.",
    price_cents: 48000,
    stock_quantity: 48,
    image_url: "/assets/beverages/citrus-spritz.avif",
    is_featured: true,
    volume_label: "330ml",
  },
  {
    category_slug: "sparkling-tonics",
    name: "Botanical Dry Tonic 4-Pack",
    slug: "botanical-dry-tonic-4-pack",
    short_description: "Crisp quinine and lemongrass tonic water calibrated for botanical mixers.",
    description:
      "Four 250ml fluted glass bottles of our dry signature tonic, lightly perfumed with lemon verbena and green cardamom.",
    price_cents: 135000,
    stock_quantity: 35,
    image_url: "/assets/beverages/botanical-tonic.avif",
    is_featured: false,
    volume_label: "4 x 250ml",
  },
  {
    category_slug: "sparkling-tonics",
    name: "Wild Berry Botanical Fizz",
    slug: "wild-berry-botanical-fizz",
    short_description: "Pressed highland raspberry, red currant, and sparkling hibiscus soda.",
    description:
      "Lightly tart and deeply refreshing, made from whole cold-pressed berries and fine carbonation with no refined cane sugar.",
    price_cents: 38000,
    stock_quantity: 52,
    image_url: "/assets/beverages/berry-fizz.jpeg",
    is_featured: false,
    volume_label: "330ml",
  },

  // Cold-Pressed Juices (3)
  {
    category_slug: "cold-pressed-juices",
    name: "Blood Orange & Passionfruit Nectar",
    slug: "blood-orange-passionfruit-nectar",
    short_description: "Silky cold-pressed blood orange balanced with aromatic Kenyan passionfruit.",
    description:
      "Hydraulically cold-pressed within 24 hours of harvest to preserve natural vitamin brightness, vibrant color, and layered tropical acidity.",
    price_cents: 85000,
    stock_quantity: 30,
    image_url: "/assets/categories/cold-pressed.jpg",
    is_featured: true,
    volume_label: "750ml",
  },
  {
    category_slug: "cold-pressed-juices",
    name: "Golden Mango & Turmeric Press",
    slug: "golden-mango-turmeric-press",
    short_description: "Velvety Apple mango, fresh ginger root, and raw golden turmeric.",
    description:
      "Rich coastal mango nectar lifted by warming fresh-pressed turmeric and a pinch of black pepper for crisp aromatic depth.",
    price_cents: 78000,
    stock_quantity: 25,
    image_url: "/assets/categories/cold-pressed.jpg",
    is_featured: false,
    volume_label: "750ml",
  },
  {
    category_slug: "cold-pressed-juices",
    name: "Green Orchard & Mint Press",
    slug: "green-orchard-mint-press",
    short_description: "Crisp green apple, cucumber, lime zest, and crushed garden mint.",
    description:
      "Cooling and hydrating cold-pressed blend bottled chilled with zero added water or concentrates.",
    price_cents: 72000,
    stock_quantity: 18,
    image_url: "/assets/beverages/club-soda.jpeg",
    is_featured: false,
    volume_label: "500ml",
  },

  // Specialty Teas (3)
  {
    category_slug: "specialty-teas",
    name: "Mt. Kenya Silver Needle Cold Tea",
    slug: "mt-kenya-silver-needle-cold-tea",
    short_description: "Delicate sun-dried white tea buds cold-brewed for 18 hours for honeyed clarity.",
    description:
      "Sourced from smallholders on the slopes of Mount Kenya, this rare silver-tip white tea delivers notes of white peach, wildflower honey, and clean minerality.",
    price_cents: 95000,
    stock_quantity: 27,
    image_url: "/assets/categories/specialty-tea.jpg",
    is_featured: true,
    volume_label: "250ml",
  },
  {
    category_slug: "specialty-teas",
    name: "Highland Purple Tea & Bergamot",
    slug: "highland-purple-tea-bergamot",
    short_description: "Antioxidant-rich Nandi Hills purple tea steeped with cold-pressed bergamot oil.",
    description:
      "Bright, structured, and gently tannic like a chilled rosé, infused with aromatic Mediterranean bergamot peel.",
    price_cents: 110000,
    stock_quantity: 21,
    image_url: "/assets/categories/specialty-tea.jpg",
    is_featured: false,
    volume_label: "500ml",
  },
  {
    category_slug: "specialty-teas",
    name: "Roasted Oolong & Osmanthus",
    slug: "roasted-oolong-osmanthus",
    short_description: "Toasted amber oolong leaves layered with fragrant apricot-like osmanthus blossom.",
    description:
      "Smooth, rounded, and naturally sweet with a lingering roasted grain finish. Serve chilled in a stemmed glass.",
    price_cents: 98000,
    stock_quantity: 14,
    image_url: "/assets/beverages/zero-wine.avif",
    is_featured: false,
    volume_label: "500ml",
  },

  // Craft Cold Brew (3)
  {
    category_slug: "craft-cold-brew",
    name: "Kirinyaga AA Nitro Cold Brew",
    slug: "kirinyaga-aa-nitro-cold-brew",
    short_description: "Single-origin washed AA Kenyan coffee with creamy nitrogen micro-foam.",
    description:
      "Roasted light-medium to highlight blackcurrant and dark cacao notes, cold-extracted over 20 hours and nitrogen-charged for a velvety crema.",
    price_cents: 65000,
    stock_quantity: 40,
    image_url: "/assets/categories/craft-coffee.jpg",
    is_featured: true,
    volume_label: "330ml",
  },
  {
    category_slug: "craft-cold-brew",
    name: "Nyeri Cascara & Espresso Tonic",
    slug: "nyeri-cascara-espresso-tonic",
    short_description: "Sparkling coffee cherry cascara paired with crisp cold-extracted espresso.",
    description:
      "Effervescent, bittersweet, and bright with notes of dried cherry, dark caramel, and citrus zest.",
    price_cents: 58000,
    stock_quantity: 33,
    image_url: "/assets/categories/craft-coffee.jpg",
    is_featured: false,
    volume_label: "330ml",
  },
  {
    category_slug: "craft-cold-brew",
    name: "Reserve Cold Brew Concentrate",
    slug: "reserve-cold-brew-concentrate",
    short_description: "Rich 1:3 dilution craft coffee concentrate yielding up to 10 café-grade serves.",
    description:
      "Slow-dripped Kenyan Peaberry concentrate crafted for effortless iced lattes, espresso tonics, and zero-proof coffee cocktails at home.",
    price_cents: 195000,
    stock_quantity: 15,
    image_url: "/assets/categories/craft-coffee.jpg",
    is_featured: false,
    volume_label: "750ml",
  },

  // Mocktail Mixers (3)
  {
    category_slug: "mocktail-mixers",
    name: "Spiced Ginger & Clove Cordial",
    slug: "spiced-ginger-clove-cordial",
    short_description: "Fiery organic ginger root simmered with Zanzibar cloves and raw cane.",
    description:
      "A rich, warming cordial built to elevate sparkling water, zero-proof mules, or chilled highland tea.",
    price_cents: 145000,
    stock_quantity: 26,
    image_url: "/assets/categories/mocktail-mixers.jpg",
    is_featured: true,
    volume_label: "375ml",
  },
  {
    category_slug: "mocktail-mixers",
    name: "Smoked Cardamom Bitter Syrup",
    slug: "smoked-cardamom-bitter-syrup",
    short_description: "Toasted green cardamom, gentian bark, and burnt demerara aromatic syrup.",
    description:
      "Brings bar-caliber depth and structure to zero-proof old fashioneds, espresso tonics, and citrus spritzes.",
    price_cents: 155000,
    stock_quantity: 12,
    image_url: "/assets/categories/mocktail-mixers.jpg",
    is_featured: false,
    volume_label: "375ml",
  },
  {
    category_slug: "mocktail-mixers",
    name: "Artisanal Soda & Mixer Flight",
    slug: "artisanal-soda-mixer-flight",
    short_description: "Curated six-bottle tasting box of botanical tonics, ginger beer, and soda water.",
    description:
      "Everything needed to host an effortless zero-proof tasting evening, pairing six distinct sparkling mixers in 250ml glass bottles.",
    price_cents: 185000,
    stock_quantity: 20,
    image_url: "/assets/beverages/soda-mixers.avif",
    is_featured: false,
    volume_label: "6 x 250ml",
  },
];

async function seed() {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("Error: DATABASE_URL or DIRECT_URL must be set in .env.local or environment.");
    process.exit(1);
  }

  const isLocal =
    connectionString.includes("localhost") || connectionString.includes("127.0.0.1");

  const pool = new Pool({
    connectionString,
    max: 2,
    connectionTimeoutMillis: 15_000,
    ssl: isLocal ? false : { rejectUnauthorized: true },
  });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const categoryIds = new Map<string, number>();

    for (const category of CATEGORIES) {
      const { rows } = await client.query<{ id: number }>(
        `
        INSERT INTO categories (name, slug, description, image_url, sort_order)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (slug) DO UPDATE SET
          name = EXCLUDED.name,
          description = EXCLUDED.description,
          image_url = EXCLUDED.image_url,
          sort_order = EXCLUDED.sort_order
        RETURNING id;
        `,
        [
          category.name,
          category.slug,
          category.description,
          category.image_url,
          category.sort_order,
        ],
      );
      const id = rows[0]?.id;
      if (!id) throw new Error(`Failed to upsert category ${category.slug}`);
      categoryIds.set(category.slug, id);
    }

    for (const product of PRODUCTS) {
      const categoryId = categoryIds.get(product.category_slug);
      if (!categoryId) throw new Error(`Missing category ${product.category_slug}`);

      await client.query(
        `
        INSERT INTO products (
          category_id, name, slug, short_description, description,
          price_cents, currency, stock_quantity, image_url,
          is_active, is_featured, volume_label
        )
        VALUES ($1, $2, $3, $4, $5, $6, 'KES', $7, $8, TRUE, $9, $10)
        ON CONFLICT (slug) DO UPDATE SET
          category_id = EXCLUDED.category_id,
          name = EXCLUDED.name,
          short_description = EXCLUDED.short_description,
          description = EXCLUDED.description,
          price_cents = EXCLUDED.price_cents,
          stock_quantity = EXCLUDED.stock_quantity,
          image_url = EXCLUDED.image_url,
          is_featured = EXCLUDED.is_featured,
          volume_label = EXCLUDED.volume_label,
          deleted_at = NULL;
        `,
        [
          categoryId,
          product.name,
          product.slug,
          product.short_description,
          product.description,
          product.price_cents,
          product.stock_quantity,
          product.image_url,
          product.is_featured,
          product.volume_label,
        ],
      );
    }

    await client.query("COMMIT");
    console.log(
      `Seed complete: ${CATEGORIES.length} categories and ${PRODUCTS.length} non-alcoholic beverages ready.`,
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
