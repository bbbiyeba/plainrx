import { readFileSync } from "node:fs";
import { beforeAll, describe, it } from "vitest";
import { LANGUAGES } from "@/lib/languages";
import { SAMPLE_DRAFT, SAMPLE_TEXT } from "@/lib/sample";
import { checkTranslation, labelItems, planItems } from "@/lib/translate";
import { normalize, verifyPlan } from "@/lib/verify";
import { CASES } from "./cases";

try {
  process.loadEnvFile(".env.local");
} catch {
  // No local file. Use the shell's environment.
}
process.env.PLAINRX_LIVE_AI = "1";

beforeAll(() => {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not set. See \"Live AI test\" in README.md.");
});

describe.concurrent("live plans", () => {
  for (const testCase of CASES) {
    it(testCase.name, async ({ expect }) => {
      const { simplify } = await import("@/lib/server/ai");
      const plan = verifyPlan(testCase.text, await simplify(testCase.text));
      console.log(
        [
          `${testCase.name}: grade ${plan.readingGrade}, missed doses ${plan.missedDoses.length}`,
          ...plan.medicines.map((m) => `  ${m.name} [${m.action}] ${m.plain} ${m.flags.join(", ")}`),
          ...[...plan.steps, ...plan.warningSigns].map((s) => `  - ${s.text} ${s.flags.join(", ")}`),
        ].join("\n"),
      );

      for (const want of testCase.medicines) {
        const found = plan.medicines.filter((m) => normalize(m.name).includes(normalize(want.name)));
        expect.soft(found.length, `${want.name} is listed`).toBeGreaterThan(0);
        for (const med of found) {
          expect.soft(med.action === "stop", `${want.name} stop`).toBe(!!want.stop);
          if (want.mustFlag) expect.soft(med.flags, `${want.name} is flagged`).not.toEqual([]);
          if (med.flags.length || want.stop) continue;
          // Not flagged, so the patient will trust it. It has to be right.
          expect.soft(med.dose && normalize(med.dose), `${want.name} dose`).toContain(normalize(want.dose ?? "flagged"));
          expect.soft(med.timesPerDay, `${want.name} times per day`).toBe(want.timesPerDay);
        }
      }
      expect.soft(plan.appointments.length, "visits").toBe(testCase.visits);
      expect.soft(plan.readingGrade, "reading grade").toBeLessThanOrEqual(7.5);
    });
  }
});

it.concurrent("reads a photo and leaves out who the patient is", async ({ expect }) => {
  const { transcribe } = await import("@/lib/server/ai");
  const photo = readFileSync(new URL("./fixtures/paper-photo.jpg", import.meta.url), "base64");
  const { text, readable } = await transcribe("image/jpeg", photo);
  console.log(`photo:\n${text}`);
  expect.soft(readable).toBe(true);
  for (const line of [
    "amoxicillin 500 mg capsule, 1 capsule PO TID for 7 days",
    "warfarin 2.5 mg tablet, 1 tablet by mouth once daily",
    "STOP ibuprofen 400 mg",
    "Tuesday, March 9, 2027 at 2:30 PM",
    "555-0142",
    "101.5 F",
  ]) {
    expect.soft(normalize(text)).toContain(normalize(line));
  }
  for (const secret of ["Pat Example", "01/02/1960", "SAMPLE-77"]) expect.soft(text).not.toContain(secret);
});

/** Checks numbers and medicine names only. A person still has to judge the wording. */
describe.concurrent("live translations", () => {
  const items = [...planItems(verifyPlan(SAMPLE_TEXT, SAMPLE_DRAFT)), ...labelItems()];
  for (const { code, english } of LANGUAGES) {
    it(english, async ({ expect }) => {
      const { translate } = await import("@/lib/server/ai");
      const { text, failed } = checkTranslation(code, items, await translate(code, items));
      console.log(`${english}: ${failed.length} failed. ${text.m1}`);
      expect(failed).toEqual([]);
    });
  }
});
