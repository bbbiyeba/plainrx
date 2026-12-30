import { existsSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { SAMPLE_DRAFT, SAMPLE_TEXT } from "@/lib/sample";
import { joinParts, recordingUrl, speechFor, type Reading } from "@/lib/speech";
import { verifyPlan } from "@/lib/verify";

const plan = verifyPlan(SAMPLE_TEXT, SAMPLE_DRAFT);
const readings: Reading[] = ["all", "warningSigns", "medicines", "steps", "appointments", "questions"];
const lines = Object.fromEntries(
  readings.flatMap((r) => joinParts(speechFor(plan, null, r))).map((s) => [recordingUrl(s.text), s.text]),
);

// After changing a line: npx vitest run -u tests/recordings.test.ts, then run scripts/record-voice.py.
it("lists every line to record", async () => {
  await expect(`${JSON.stringify(lines, null, 2)}\n`).toMatchFileSnapshot("../scripts/voice-lines.json");
});

it("has a recording for every line, and no old ones", () => {
  for (const url of Object.keys(lines)) expect(existsSync(`public${url}`), lines[url]).toBe(true);
  expect(readdirSync("public/voice").length).toBe(Object.keys(lines).length);
});
