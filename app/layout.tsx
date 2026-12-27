import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "PlainRx: your discharge papers in plain words",
  description: "Turn hospital discharge papers into simple steps, a medicine list, and reminders.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

const demo = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {demo && (
          <p className="demo" role="note">
            <strong>Test version.</strong> Do not use real patient papers. Use the sample.
          </p>
        )}
        <header className="top">
          <Link href="/" className="brand">
            Plain<span>Rx</span>
          </Link>
          <Link href="/privacy">Privacy</Link>
        </header>
        <main>{children}</main>
        <footer>
          <p>
            PlainRx is a reading helper. It does not replace your doctor, nurse, or pharmacist, and it can make
            mistakes. If you think this is an emergency, <a href="tel:911">call 911</a>.
          </p>
        </footer>
      </body>
    </html>
  );
}
