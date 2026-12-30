import { describe, expect, it } from "vitest";
import { DEMO_LANGUAGE } from "@/lib/languages";
import { SAMPLE_DRAFT, SAMPLE_TEXT } from "@/lib/sample";
import { joinParts, pickVoice, speechFor } from "@/lib/speech";
import { labelItems, planItems } from "@/lib/translate";
import { verifyPlan } from "@/lib/verify";

const voice = (name: string, lang: string, localService = true, isDefault = false) => ({ name, lang, localService, default: isDefault });
const plan = verifyPlan(SAMPLE_TEXT, SAMPLE_DRAFT);
const spanish = {
  language: DEMO_LANGUAGE,
  failed: [],
  text: Object.fromEntries([...planItems(plan), ...labelItems()].map((i) => [i.id, `ES ${i.text}`])),
};

describe("pickVoice", () => {
  it("never uses a voice that sends words away", () => {
    expect(pickVoice([voice("Google US English", "en-US", false, true)], "en")).toBeNull();
    expect(pickVoice([voice("Google", "en-US", false, true), voice("Samantha", "en-US")], "en")?.name).toBe("Samantha");
  });
  it("prefers the closest region and skips joke voices", () => {
    const voices = [voice("Mónica", "es-ES"), voice("Eddy (Spanish (Mexico))", "es-MX"), voice("Paulina", "es-MX")];
    expect(pickVoice(voices, "es")?.name).toBe("Paulina");
  });
  it("prefers a more natural voice, but still only one on the device", () => {
    const voices = [voice("Samantha", "en-US", true, true), voice("Ava (Premium)", "en-US"), voice("Aria Online (Natural)", "en-US", false)];
    expect(pickVoice(voices, "en")?.name).toBe("Ava (Premium)");
  });
  it("reads Android and Filipino tags and keeps the two Chinese scripts apart", () => {
    expect(pickVoice([voice("a", "fil_PH")], "tl")?.name).toBe("a");
    expect(pickVoice([voice("a", "zh-CN"), voice("b", "zh-TW")], "zh-Hant")?.name).toBe("b");
    expect(pickVoice([voice("a", "zh-CN")], "zh-Hant")).toBeNull();
  });
  it("does not borrow another language", () => expect(pickVoice([voice("a", "en-US")], "ht")).toBeNull());
});

describe("joinParts", () => {
  it("reads a medicine as one thought and keeps headings apart", () => {
    const said = joinParts(speechFor(plan, null, "medicines"));
    expect(said[0]!.text).toBe("Your medicines");
    expect(said.find((s) => s.id === "m1")?.text).toBe(
      "amoxicillin. New: start taking. Take 1 capsule of amoxicillin by mouth 3 times a day for 7 days. Dose: 500 milligrams",
    );
  });
  it("does not mix languages in one part", () => {
    const m1 = joinParts(speechFor(plan, spanish, "medicines")).filter((s) => s.id === "m1");
    expect(m1.map((s) => s.lang)).toEqual(["en", "es"]);
  });
});

describe("speechFor", () => {
  const texts = (...args: Parameters<typeof speechFor>) => speechFor(...args).map((s) => s.text);

  it("reads every item and starts with the safety message", () => {
    const all = speechFor(plan, null, "all");
    expect(all[0]!.text).toContain("does not replace your care team");
    const ids = new Set(all.map((s) => s.id));
    for (const item of [...plan.warningSigns, ...plan.medicines, ...plan.steps, ...plan.appointments]) expect(ids).toContain(item.id);
  });
  it("reads the warning with a medicine it is unsure about, even in one section", () => {
    const unsure = plan.medicines.find((m) => m.flags.length)!;
    const said = speechFor(plan, null, "medicines").filter((s) => s.id === unsure.id).map((s) => s.text);
    expect(said).toContain("We are not sure about this. Check with your care team.");
    expect(said).toContain(unsure.unsureReason);
  });
  it("reads doses we could not place", () => {
    expect(texts({ ...plan, missedDoses: ["warfarin 5 mg"] }, null, "medicines")).toContain("warfarin 5 milligrams");
  });
  it("says units as words", () => {
    expect(texts(plan, null, "medicines")).toContain("500 milligrams");
    expect(texts(plan, null, "warningSigns")).toContain("Your fever goes above 101.5 degrees Fahrenheit.");
  });
  it("says 911 one digit at a time, in any language", () => {
    expect(texts(plan, null, "all")).toContain("If you think this is an emergency, call 9 1 1 now.");
    const said = texts(plan, { ...spanish, language: "vi" }, "all");
    expect(said.some((t) => t.includes("9 1 1"))).toBe(true);
    expect(said.some((t) => t.includes("911"))).toBe(false);
  });
  it("says units in Spanish", () => {
    expect(texts(plan, spanish, "medicines")).toContain("500 miligramos");
    expect(texts(plan, spanish, "warningSigns")).toContain("ES Your fever goes above 101.5 grados Fahrenheit.");
  });
  it("says a translation was made by a computer, and uses English for parts that failed", () => {
    const text: Record<string, string> = { ...spanish.text };
    delete text.m1;
    const said = speechFor(plan, { ...spanish, text }, "medicines");
    expect(said[0]!.text).toContain("A computer made this translation");
    expect(said.find((s) => s.text.startsWith("Take 1 capsule"))?.lang).toBe("en");
    expect(said.find((s) => s.text.startsWith("ES Take 1 tablet"))?.lang).toBe("es");
  });
});
