import { describe, expect, it } from "vitest";
import { SAMPLE_DRAFT, SAMPLE_TEXT } from "@/lib/sample";
import type { DraftPlan } from "@/lib/schema";
import { findMissedDoses, verifyPlan } from "@/lib/verify";

const change = (edit: (d: DraftPlan) => void) => {
  const draft = structuredClone(SAMPLE_DRAFT);
  edit(draft);
  return verifyPlan(SAMPLE_TEXT, draft);
};

describe("verifyPlan", () => {
  it("leaves a faithful draft unflagged except for real gaps in the papers", () => {
    const plan = verifyPlan(SAMPLE_TEXT, SAMPLE_DRAFT);
    const flagged = [...plan.steps, ...plan.warningSigns, ...plan.medicines, ...plan.appointments]
      .filter((i) => i.flags.length)
      .map((i) => [i.id, i.flags]);
    expect(flagged).toEqual([
      ["m5", ["model_unsure", "dose_missing"]],
      ["a2", ["date_missing"]],
    ]);
    expect(plan.missedDoses).toEqual([]);
    expect(plan.readingGrade).toBeLessThan(7);
  });

  it("flags an invented quote", () => {
    const plan = change((d) => (d.steps[0]!.quote = "Walk 5 miles a day."));
    expect(plan.steps[0]!.flags).toContain("quote_not_found");
  });

  it.each(["50 mg", "5000 mg", "0 mg", "5 mg"])("flags a wrong dose: %s", (dose) => {
    expect(change((d) => (d.medicines[0]!.dose = dose)).medicines[0]!.flags).toContain("number_mismatch");
  });

  it("does not accept 5 mg when the papers say .5 mg or 2.5 mg", () => {
    for (const printed of [".5 mg", "2.5 mg", "0.5 mg"]) {
      const quote = `START warfarin ${printed} once daily`;
      const draft = structuredClone(SAMPLE_DRAFT);
      draft.medicines = [
        { ...draft.medicines[1]!, name: "warfarin", dose: "5 mg", directions: "once daily", plain: "Take it once a day.", quote },
      ];
      expect(verifyPlan(quote, draft).medicines[0]!.flags).toContain("number_mismatch");
    }
  });

  it("flags a wrong number in the plain sentence", () => {
    const plan = change((d) => (d.medicines[0]!.plain = "Take 2 capsules 4 times a day for 7 days."));
    expect(plan.medicines[0]!.flags).toContain("number_mismatch");
  });

  it("drops a times-per-day that disagrees with the printed directions", () => {
    const med = change((d) => (d.medicines[0]!.timesPerDay = 2)).medicines[0]!;
    expect(med.flags).toContain("schedule_unclear");
    expect(med.timesPerDay).toBeNull();
  });

  it("drops an unsupported duration", () => {
    const med = change((d) => (d.medicines[1]!.durationDays = 30)).medicines[1]!;
    expect(med.durationDays).toBeNull();
    expect(med.flags).toContain("number_mismatch");
  });

  it.each([
    ["wrong day", "2027-03-10", "14:30"],
    ["wrong month", "2027-04-09", "14:30"],
    ["wrong year", "2028-03-09", "14:30"],
    ["impossible date", "2027-02-31", "14:30"],
    ["wrong half of the day", "2027-03-09", "02:30"],
  ])("flags an appointment with the %s", (_name, date, time) => {
    const visit = change((d) => Object.assign(d.appointments[0]!, { date, time })).appointments[0]!;
    expect(visit.flags).toContain("date_mismatch");
    expect(visit.time).toBeNull();
  });

  it("flags papers whose weekday and date disagree", () => {
    const text = SAMPLE_TEXT.replace("Tuesday, March 9", "Monday, March 9");
    const draft = structuredClone(SAMPLE_DRAFT);
    draft.appointments[0]!.quote = draft.appointments[0]!.quote.replace("Tuesday", "Monday");
    expect(verifyPlan(text, draft).appointments[0]!.flags).toContain("date_mismatch");
  });

  it("reports a medicine the draft left out", () => {
    const plan = change((d) => d.medicines.splice(1, 1));
    expect(plan.missedDoses).toEqual(["CONTINUE lisinopril 10 mg tablet, take 1 tablet by mouth once daily"]);
  });

  it("reports a left-out medicine that shares a dose with one that was kept", () => {
    const text = "Metoprolol 25 mg daily\nLosartan 25 mg daily";
    expect(findMissedDoses(text, ["Metoprolol 25 mg daily"])).toEqual(["Losartan 25 mg daily"]);
  });
});
