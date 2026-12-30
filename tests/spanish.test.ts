import { expect, it } from "vitest";
import { DEMO_SPANISH } from "@/lib/demo-es";
import { DEMO_LANGUAGE } from "@/lib/languages";
import { SAMPLE_DRAFT, SAMPLE_TEXT } from "@/lib/sample";
import { checkTranslation, labelItems, planItems } from "@/lib/translate";
import { verifyPlan } from "@/lib/verify";

const plan = planItems(verifyPlan(SAMPLE_TEXT, SAMPLE_DRAFT));
const labels = labelItems();

const table = (items: { id: string; text: string }[]) =>
  [
    "| ID | English | Spanish | OK, or your fix |",
    "| --- | --- | --- | --- |",
    ...items.map(({ id, text }) => `| ${id} | ${text} | ${DEMO_SPANISH[id]} | |`),
  ].join("\n");

const SHEET = `# Spanish review sheet

**Status: not reviewed yet.** For a fluent Spanish speaker, ideally a medical interpreter or translator.
This is every Spanish sentence in the PlainRx demo. The papers are made up.

## What to look for

- Could anyone take the wrong amount, at the wrong time, or miss a warning?
- Does it mean the same as the English, with nothing added or left out?
- Would people from different countries understand it?
- Is it polite, simple and natural?

Medicine names stay in English on purpose, so they match the bottle and the papers.

## Please decide these

1. **w3:** the fever limit is only in Fahrenheit, like the papers. Many readers think in Celsius. Should it show both?
2. **m3:** is "Si le silba el pecho" the clearest way to say "if you wheeze"?
3. **m5:** should the Spanish name (prednisona) appear next to the English one?
4. **s1:** does "Camine todo lo que pueda sin sentirse mal" sound like pushing too hard?

## The plan

${table(plan)}

## Buttons, headings and messages

${table(labels)}
`;

it("has checked Spanish for every sentence", () => {
  const received = Object.entries(DEMO_SPANISH).map(([id, text]) => ({ id, text }));
  expect(checkTranslation(DEMO_LANGUAGE, [...plan, ...labels], received).failed).toEqual([]);
});

it("keeps the review sheet up to date", async () => {
  await expect(SHEET).toMatchFileSnapshot("../docs/SPANISH-REVIEW.md");
});
