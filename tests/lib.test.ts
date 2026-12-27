import { describe, expect, it } from "vitest";
import { digitRuns, numbersIn, timesPerDay } from "@/lib/numbers";
import { gradeLevel } from "@/lib/readability";
import { redact } from "@/lib/redact";
import { buildCalendar, reminderBlock } from "@/lib/reminders";
import { SAMPLE_DRAFT, SAMPLE_TEXT } from "@/lib/sample";
import { checkTranslation, planItems } from "@/lib/translate";
import { verifyPlan } from "@/lib/verify";

describe("timesPerDay", () => {
  it.each([
    ["1 capsule PO TID for 7 days", 3],
    ["1 tab b.i.d.", 2],
    ["take twice a day", 2],
    ["take 2 tablets three times daily", 3],
    ["2 times per day", 2],
    ["every 8 hours", 3],
    ["q12h", 2],
    ["1 tablet by mouth daily", 1],
    ["take at bedtime", 1],
    ["every 5 hours", null],
    ["take as directed", null],
    ["take for 7 days", null],
    ["take 2 tablets a day", null],
    ["every morning and at bedtime", null],
    ["once daily every other day", null],
    ["twice daily with breakfast and dinner", 2],
    ["2 times a day, then once daily", null],
  ])("%s", (text, expected) => expect(timesPerDay(text)).toBe(expected));
});

describe("numbers", () => {
  it("reads decimals, thousands and words", () => {
    expect([...numbersIn(".5 mg, 1,000 units, two pills")]).toEqual([0.5, 1000, 2]);
  });
  it("reads digits in other scripts", () => expect(digitRuns("٥٠٠ و १२")).toEqual(["500", "12"]));
});

it("scores plain text lower than clinical text", () => {
  expect(gradeLevel("Take one pill each day. Drink more water.")).toBeLessThan(4);
  expect(gradeLevel("Maintain adequate hydration and avoid strenuous physical exertion.")).toBeGreaterThan(10);
});

describe("redact", () => {
  it("removes labelled identifiers and keeps the instructions", () => {
    const { text, removed } = redact(
      "Patient Name: Jane Q. Doe  DOB: 01/02/1950  MRN: 12345678\nSSN 123-45-6789\nMedication name: lisinopril 10 mg\nCall 555-0142",
    );
    expect(text).toBe(
      "Patient Name: [removed]  DOB: [removed]  MRN: [removed]\nSSN [removed]\nMedication name: lisinopril 10 mg\nCall 555-0142",
    );
    expect(removed).toBe(4);
  });
  it("does not change the sample", () => expect(redact(SAMPLE_TEXT).text).toBe(SAMPLE_TEXT));
});

describe("reminders", () => {
  const plan = verifyPlan(SAMPLE_TEXT, SAMPLE_DRAFT);
  const [amoxicillin, , albuterol, ibuprofen, prednisone] = plan.medicines;
  const build = (showDetails: boolean) =>
    buildCalendar(
      [{ medicine: amoxicillin!, times: ["08:00", "20:00", "20:00", ""] }],
      [{ appointment: plan.appointments[0]!, at: "2027-03-09T14:30" }],
      { showDetails, now: new Date(2027, 2, 1, 12, 0), uid: () => "id" },
    );

  it("only allows reminders for clear daily medicines", () => {
    expect(reminderBlock(amoxicillin!, false)).toBeNull();
    expect(reminderBlock(albuterol!, false)).toBe("not_daily");
    expect(reminderBlock(ibuprofen!, true)).toBe("stopped");
    expect(reminderBlock(prednisone!, true)).toBe("not_daily");
    const flagged = { ...amoxicillin!, flags: ["quote_not_found" as const] };
    expect(reminderBlock(flagged, false)).toBe("needs_check");
    expect(reminderBlock(flagged, true)).toBeNull();
  });

  it("starts at the next occurrence and stops after the printed number of days", () => {
    const ics = build(true);
    expect(ics).toContain("DTSTART:20270302T080000");
    expect(ics).toContain("DTSTART:20270301T200000");
    expect(ics.match(/COUNT=7/g)).toHaveLength(2);
    expect(ics).toContain("DTSTART:20270309T143000");
  });

  it("hides health details unless asked", () => {
    expect(build(true)).toContain("amoxicillin");
    expect(build(false)).not.toMatch(/amoxicillin|500 mg|Rivera|555-0142/);
  });

  it("escapes text and folds long lines", () => {
    const ics = buildCalendar(
      [{ medicine: { ...amoxicillin!, directions: `a,b;c\n${"é".repeat(80)}` }, times: ["08:00"] }],
      [],
      { showDetails: true },
    );
    expect(ics).toContain("a\\,b\\;c\\n");
    for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
});

describe("checkTranslation", () => {
  const sent = [{ id: "m1", text: "Take 1 capsule of amoxicillin 0.5 mg.", keep: "amoxicillin" }];
  const check = (text: string) => checkTranslation("es", sent, [{ id: "m1", text }]).failed;

  it("accepts a faithful translation, including decimal commas", () => {
    expect(check("Tome 1 cápsula de amoxicillin 0,5 mg.")).toEqual([]);
  });
  it.each([
    ["changed dose", "Tome 1 cápsula de amoxicillin 5 mg."],
    ["lost name", "Tome 1 cápsula de 0,5 mg."],
    ["empty", " "],
  ])("rejects a %s", (_n, text) => expect(check(text)).toEqual(["m1"]));

  it("marks missing items as failed", () => {
    expect(checkTranslation("es", sent, []).failed).toEqual(["m1"]);
  });
  it("gives every plan item its own id", () => {
    const ids = planItems(verifyPlan(SAMPLE_TEXT, SAMPLE_DRAFT)).map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
