import type { Metadata } from "next";
import { PlainRxApp } from "@/components/PlainRxApp";
import { isDemo } from "@/lib/server/mode";

export const metadata: Metadata = { title: "Make a plan" };

export default function AppPage() {
  return (
    <main className="narrow">
      <PlainRxApp demo={isDemo()} />
    </main>
  );
}
