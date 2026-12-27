"use client";

import { useState, type ReactNode } from "react";

export interface SampleLine {
  id: string;
  quote: string;
  kind: string;
  plain: string;
  /** Why the app is unsure, or null when it is not. */
  unsure: string | null;
}

export function SampleExplorer({ text, lines }: { text: string; lines: SampleLine[] }) {
  const [picked, setPicked] = useState(lines[0]!);

  const placed = lines
    .map((line) => ({ line, at: text.indexOf(line.quote) }))
    .filter((p) => p.at !== -1)
    .sort((a, b) => a.at - b.at);

  const paper: ReactNode[] = [];
  let end = 0;
  for (const { line, at } of placed) {
    if (at < end) continue;
    paper.push(text.slice(end, at));
    paper.push(
      <button key={line.id} type="button" aria-pressed={picked.id === line.id} onClick={() => setPicked(line)}>
        {line.quote}
      </button>,
    );
    end = at + line.quote.length;
  }
  paper.push(text.slice(end));

  return (
    <div className="explorer">
      <div className="slip">{paper}</div>
      <div className="meaning" aria-live="polite">
        <p className="kind">{picked.kind}</p>
        <p className="plain">{picked.plain}</p>
        {picked.unsure && (
          <div className="unsure">
            <strong>We are not sure about this. Check with your care team.</strong>
            <p>{picked.unsure}</p>
          </div>
        )}
      </div>
    </div>
  );
}
