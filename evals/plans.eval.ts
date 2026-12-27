import { describe, it } from "vitest";
import { normalize, verifyPlan } from "@/lib/verify";
import { CASES } from "./cases";

try {
  process.loadEnvFile(".env.local");
} catch {
  // No local file. Use the shell's environment.
}
process.env.PLAINRX_LIVE_AI = "1";

describe.concurrent("live plans", () => {
  for (const testCase of CASES) {
    it(testCase.name, async ({ expect }) => {
      const { simplify } = await import("@/lib/server/ai");
      const plan = verifyPlan(testCase.text, await simplify(testCase.text));
      console.log(`${testCase.name}: grade ${plan.readingGrade}, missed doses ${plan.missedDoses.length}`);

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
