import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next } from "next/font/google";
import Link from "next/link";
import { showTestBanner } from "@/lib/server/mode";
import "./globals.css";

// Drawn by the Braille Institute to keep look-alike letters and numbers apart (1 l I, 0 O).
const sans = Atkinson_Hyperlegible_Next({ subsets: ["latin", "latin-ext"], variable: "--font-sans", adjustFontFallback: false });
const mono = Atkinson_Hyperlegible_Mono({ subsets: ["latin"], variable: "--font-mono", adjustFontFallback: false });

// Vercel sets this to the site's public address, which link previews need.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: { default: "PlainRx: hospital papers in plain words", template: "%s | PlainRx" },
  description: "PlainRx turns hospital discharge papers into simple steps, a medicine list, and reminders.",
  openGraph: { type: "website", siteName: "PlainRx" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#14233a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        {showTestBanner() && (
          <p className="demo" role="note">
            <strong>Test version.</strong> Do not use real patient papers.
          </p>
        )}
        <header className="top">
          <Link href="/" className="brand">
            Plain<mark>Rx</mark>
          </Link>
          <nav aria-label="Main">
            <Link href="/#how" className="wide-only">
              How it works
            </Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/app" className="nav-cta">
              Open the app
            </Link>
          </nav>
        </header>
        {children}
        <footer>
          <div>
            <p className="brand">
              Plain<mark>Rx</mark>
            </p>
            <p>
              PlainRx is a reading helper. It does not replace your doctor, nurse, or pharmacist, and it can make
              mistakes. If you think this is an emergency, <a href="tel:911">call 911</a>.
            </p>
            <p className="credits">
              <span>
                Built by Bryce Biyeba (<a href="https://github.com/bbbiyeba">@bbbiyeba</a>)
              </span>
              <Link href="/license">MIT License</Link>
              <Link href="/privacy">Privacy</Link>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
