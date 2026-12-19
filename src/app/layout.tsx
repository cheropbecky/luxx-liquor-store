import type { Metadata } from "next";
import { Cormorant_Garamond, Great_Vibes, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SplashScreen } from "@/components/SplashScreen";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-script",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Luxx — Zero-Proof Botanicals & Non-Alcoholic Elixirs",
    template: "%s | Luxx",
  },
  description:
    "Curated non-alcoholic botanical elixirs, sparkling tonics, cold-pressed nectars, and Kenyan single-origin craft beverages delivered in Nairobi.",
  openGraph: {
    title: "Luxx — Zero-Proof Botanicals & Non-Alcoholic Elixirs",
    description:
      "Where flavor meets finesse. Curated non-alcoholic botanicals, cold-pressed nectars, and zero-proof hospitality.",
    type: "website",
    locale: "en_KE",
    siteName: "Luxx",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable} ${greatVibes.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-charcoal text-cream antialiased selection:bg-gold selection:text-charcoal">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:bg-gold focus:text-charcoal focus:px-4 focus:py-2 focus:text-sm focus:font-semibold"
        >
          Skip to main content
        </a>
        <SplashScreen />
        <Navbar />
        <main id="main-content" className="flex-1 pt-20">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
