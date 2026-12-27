import { numbersIn, timesPerDay } from "./numbers";
import { gradeLevel } from "./readability";
import type { Appointment, DraftPlan, FlagCode, Medicine, Plan, Step } from "./schema";

/*
 * The model's answer is a draft. Everything here is plain code that compares the
 * draft with the patient's own papers. When something does not line up we flag it
 * and drop the derived value. We never correct it silently.
 */

export function normalize(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐-―]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function contains(haystack: string, needle: string): boolean {
  const n = normalize(needle);
  if (!n) return false;
  const h = normalize(haystack);
  // Whole words and numbers only, so "5 mg" is not found inside "25 mg" or ".5 mg".
  for (let at = h.indexOf(n); at !== -1; at = h.indexOf(n, at + 1)) {
    const before = h.slice(0, at);
    const after = h.slice(at + n.length);
    const startsClean = !/^[\p{L}\p{N}]/u.test(n) || !/([\p{L}\p{N}]|\d[.,]|(^|\s)\.)$/u.test(before);
    const endsClean = !/[\p{L}\p{N}]$/u.test(n) || !/^([\p{L}\p{N}]|[.,]\d)/u.test(after);
    if (startsClean && endsClean) return true;
  }
  return false;
}

function numbersSupported(text: string, quote: string, extra: number[] = []): boolean {
  const allowed = numbersIn(quote);
  extra.forEach((n) => allowed.add(n));
  const perDay = timesPerDay(quote);
  if (perDay !== null) allowed.add(perDay);
  return [...numbersIn(text)].every((n) => allowed.has(n));
}

function baseFlags(source: string, item: { quote: string; unsure: boolean }): Set<FlagCode> {
  const flags = new Set<FlagCode>();
  if (item.unsure) flags.add("model_unsure");
  if (!contains(source, item.quote)) flags.add("quote_not_found");
  if (/\[unclear\]/i.test(item.quote)) flags.add("unclear_text");
  return flags;
}

function checkStep(source: string, prefix: string) {
  return (draft: DraftPlan["steps"][number], i: number): Step => {
    const flags = baseFlags(source, draft);
    if (!numbersSupported(draft.text, draft.quote)) flags.add("number_mismatch");
    return { ...draft, id: `${prefix}${i + 1}`, flags: [...flags] };
  };
}

function durationSupported(days: number, quote: string): boolean {
  const q = normalize(quote);
  const numbers = numbersIn(q);
  if (/\bdays?\b/.test(q) && numbers.has(days)) return true;
  if (/\bweeks?\b/.test(q) && days % 7 === 0 && numbers.has(days / 7)) return true;
  return /\bmonths?\b/.test(q) && days % 30 === 0 && numbers.has(days / 30);
}

function checkMedicine(source: string) {
  return (draft: DraftPlan["medicines"][number], i: number): Medicine => {
    const flags = baseFlags(source, draft);
    let { timesPerDay: perDay, durationDays } = draft;
    const stopping = draft.action === "stop";

    if (!contains(draft.quote, draft.name)) flags.add("name_mismatch");
    if (draft.dose !== null && !contains(draft.quote, draft.dose)) flags.add("number_mismatch");
    if (draft.directions !== null && !contains(draft.quote, draft.directions)) flags.add("number_mismatch");
    if (draft.action === "unclear") flags.add("model_unsure");

    if (stopping) {
      perDay = null;
      durationDays = null;
    } else {
      if (draft.dose === null) flags.add("dose_missing");
      if (draft.directions === null) flags.add("schedule_unclear");
      if (draft.schedule === "daily" && (perDay === null || perDay !== timesPerDay(draft.quote))) {
        flags.add("schedule_unclear");
        perDay = null;
      }
      if (durationDays !== null && !durationSupported(durationDays, draft.quote)) {
        flags.add("number_mismatch");
        durationDays = null;
      }
    }
    if (!numbersSupported(draft.plain, draft.quote)) flags.add("number_mismatch");
    return { ...draft, timesPerDay: perDay, durationDays, id: `m${i + 1}`, flags: [...flags] };
  };
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

function dateSupported(date: string, quote: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number) as [number, number, number];
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return false;

  const q = normalize(quote);
  const weekday = /\b(sun|mon|tue|wed|thu|fri|sat)(?:day|sday|nesday|rsday|urday|s|rs|r|\.)?\b/.exec(q);
  if (weekday && WEEKDAYS[parsed.getUTCDay()] !== weekday[1]) return false;

  // Only month-first numeric dates (US papers). 04/03 could be read two ways elsewhere.
  for (const m of q.matchAll(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4}|\d{2})\b/g)) {
    const y = m[3]!.length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    if (Number(m[1]) === month && Number(m[2]) === day && y === year) return true;
  }
  const named = new RegExp(`\\b${MONTHS[month - 1]}[a-z]*\\.? ${day}(?:st|nd|rd|th)?,? ${year}\\b`);
  return named.test(q) || q.includes(date);
}

function timeSupported(time: string, quote: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) return false;
  const q = normalize(quote);
  for (const m of q.matchAll(/\b(\d{1,2})(?::(\d{2}))? ?([ap])\.?m\b/g)) {
    const hour = (Number(m[1]) % 12) + (m[3] === "p" ? 12 : 0);
    if (hour === Number(match[1]) && (m[2] ?? "00") === match[2]) return true;
  }
  return (time === "12:00" && /\bnoon\b/.test(q)) || (Number(match[1]) >= 13 && contains(q, time));
}

function checkAppointment(source: string) {
  return (draft: DraftPlan["appointments"][number], i: number): Appointment => {
    const flags = baseFlags(source, draft);
    let { date, time } = draft;
    if (date !== null && !dateSupported(date, draft.quote)) {
      flags.add("date_mismatch");
      date = null;
      time = null;
    }
    if (time !== null && !timeSupported(time, draft.quote)) {
      flags.add("date_mismatch");
      time = null;
    }
    if (draft.date === null || draft.time === null) flags.add("date_missing");
    if (draft.when !== null && !contains(draft.quote, draft.when)) flags.add("date_mismatch");
    if (!contains(draft.quote, draft.who)) flags.add("name_mismatch");
    if (draft.where !== null && !contains(source, draft.where)) flags.add("number_mismatch");
    if (!numbersSupported(draft.plain, `${draft.quote} ${draft.where ?? ""}`)) flags.add("number_mismatch");
    return { ...draft, date, time, id: `a${i + 1}`, flags: [...flags] };
  };
}

const DOSE = /(?:\d[\d,]*(?:\.\d+)?|\.\d+)\s?(?:mcg|mg|ml|units?|grams?|g|meq|puffs?|drops?|tablets?|capsules?|tabs?|caps?)\b/gi;

/** Safety net for things left out: doses printed in the papers that no item quotes. */
export function findMissedDoses(source: string, quotes: string[]): string[] {
  const missed = new Map<string, string>();
  for (const line of source.split(/\n/)) {
    for (const match of line.matchAll(DOSE)) {
      const context = line.trim().slice(0, 200);
      const covered = quotes.some((q) => contains(q, match[0]) && sharesLine(q, line));
      if (!covered) missed.set(normalize(context), context);
    }
  }
  return [...missed.values()];
}

function sharesLine(quote: string, line: string): boolean {
  const l = normalize(line);
  const q = normalize(quote);
  if (l.includes(q) || q.includes(l)) return true;
  // The quote may start or end part-way through this line.
  return quote.split(/\n/).some((part) => normalize(part).length > 5 && l.includes(normalize(part)));
}

export function verifyPlan(source: string, draft: DraftPlan): Plan {
  const steps = draft.steps.map(checkStep(source, "s"));
  const warningSigns = draft.warningSigns.map(checkStep(source, "w"));
  const medicines = draft.medicines.map(checkMedicine(source));
  const appointments = draft.appointments.map(checkAppointment(source));
  const plainText = [
    ...steps.map((s) => s.text),
    ...warningSigns.map((s) => s.text),
    ...medicines.map((m) => m.plain),
    ...appointments.map((a) => a.plain),
  ].join("\n");

  return {
    steps,
    medicines,
    appointments,
    warningSigns,
    questions: draft.questions,
    missedDoses: findMissedDoses(source, [...medicines, ...steps, ...warningSigns, ...appointments].map((i) => i.quote)),
    hasUnclearText: /\[unclear\]/i.test(source),
    readingGrade: gradeLevel(plainText),
  };
}
