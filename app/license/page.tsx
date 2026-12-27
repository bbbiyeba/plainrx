import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "License" };

// Built once from the LICENSE file, so the two always match.
export const dynamic = "force-static";

export default function License() {
  const [title, ...paragraphs] = readFileSync(join(process.cwd(), "LICENSE"), "utf8").trim().split(/\n\n+/);
  return (
    <main className="narrow stack">
      <h1>{title}</h1>
      {paragraphs.map((text) => (
        <p key={text}>{text}</p>
      ))}
    </main>
  );
}
