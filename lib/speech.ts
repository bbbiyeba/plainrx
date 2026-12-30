import { FLAG_LABELS, LABELS, type LabelKey } from "./labels";
import type { Checked, FlagCode, Plan, Translation } from "./schema";

export type SectionId = "warningSigns" | "medicines" | "steps" | "appointments" | "questions";
export type Reading = SectionId | "all";

/** One thing to say. `id` is the plan item it belongs to, so the screen can mark it. */
export interface Speech {
  id: string | null;
  text: string;
  lang: string;
}

/** The parts of a browser voice we use. */
export type Voice = Pick<SpeechSynthesisVoice, "name" | "lang" | "localService" | "default">;

/** Voice tags to look for, best first. Anything not listed uses its own code. */
const VOICE_LANGS: Record<string, string[]> = {
  en: ["en-us", "en"],
  es: ["es-us", "es-mx", "es"],
  "zh-Hans": ["zh-cn", "zh-hans", "cmn-hans", "cmn-cn", "zh-sg"],
  "zh-Hant": ["zh-tw", "zh-hant", "cmn-hant", "cmn-tw", "zh-hk"],
  tl: ["fil", "tl"],
  pt: ["pt-br", "pt"],
};

/** Joke and robot voices that Apple devices list next to the normal ones. */
const NOVELTY =
  /^(albert|bad news|bahh|bells|boing|bubbles|cellos|eddy|flo|fred|good news|grandma|grandpa|jester|junior|kathy|organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox)\b/i;

/** Names that devices give their more natural voices. */
const NATURAL = /\b(premium|enhanced|natural|siri|neural)\b/i;

/**
 * A voice for this language that is on the device. Other voices send the words to a company's
 * server, and these words are health information, so they are never used.
 */
export function pickVoice<V extends Voice>(voices: readonly V[], language: string): V | null {
  const local = voices.filter((v) => v.localService);
  for (const want of VOICE_LANGS[language] ?? [language.toLowerCase()]) {
    const matches = local.filter((v) => {
      const tag = v.lang.toLowerCase().replaceAll("_", "-");
      return tag === want || tag.startsWith(`${want}-`);
    });
    const normal = matches.filter((v) => !NOVELTY.test(v.name));
    const best = normal.find((v) => NATURAL.test(v.name)) ?? normal.find((v) => v.default) ?? normal[0] ?? matches[0];
    if (best) return best;
  }
  return null;
}

/** Reasons shown in the yellow box. The model's own reason replaces the general one. */
export const shownFlags = (item: Checked & { unsureReason: string | null }): FlagCode[] =>
  item.flags.filter((f) => f !== "model_unsure" || !item.unsureReason);

/** Units that voices often spell out or misread. Other languages keep the printed unit. */
const UNITS: Record<string, { mcg: string; mg: string; ml: string; f: string }> = {
  en: { mcg: "micrograms", mg: "milligrams", ml: "milliliters", f: "degrees Fahrenheit" },
  es: { mcg: "microgramos", mg: "miligramos", ml: "mililitros", f: "grados Fahrenheit" },
};

/** The words to say for a printed text. */
function spoken(text: string, language: string): string {
  // Said digit by digit, the way people dial it, not "nine hundred eleven".
  const said = text.replace(/\b911\b/g, "9 1 1");
  const unit = UNITS[language];
  if (!unit) return said;
  return said
    .replace(/(\d)\s*mcg\b/gi, `$1 ${unit.mcg}`)
    .replace(/(\d)\s*mg\b/gi, `$1 ${unit.mg}`)
    .replace(/(\d)\s*ml\b/gi, `$1 ${unit.ml}`)
    .replace(/(\d)\s*°?\s*F\b/g, `$1 ${unit.f}`);
}

const NUMBER_AND_UNIT = /^[\d.,\s]+(mg|mcg|g|ml)$/i;

/** Everything to say, in screen order. Warnings are always read with the item they are about. */
export function speechFor(plan: Plan, translation: Translation | null, what: Reading): Speech[] {
  const out: Speech[] = [];
  const say = (id: string | null, key: string, english: string) => {
    const translated = translation?.text[key];
    out.push(
      translated
        ? { id, text: spoken(translated, translation.language), lang: translation.language }
        : { id, text: spoken(english, "en"), lang: "en" },
    );
  };
  const label = (key: LabelKey, id: string | null = null) => say(id, `label.${key}`, LABELS[key]);
  const unsure = (item: Checked & { unsureReason: string | null }) => {
    if (!item.flags.length) return;
    label("notSure", item.id);
    if (item.unsureReason) say(item.id, `${item.id}.why`, item.unsureReason);
    for (const flag of shownFlags(item)) say(item.id, `flag.${flag}`, FLAG_LABELS[flag]);
  };

  const sections: Record<SectionId, () => void> = {
    warningSigns() {
      label("warningSigns");
      if (!plan.warningSigns.length) label("noWarningSigns");
      for (const w of plan.warningSigns) {
        say(w.id, w.id, w.text);
        unsure(w);
      }
    },
    medicines() {
      label("medicines");
      label(plan.medicines.length ? "compare" : "noMedicines");
      if (plan.missedDoses.length) {
        label("missedDoses");
        for (const line of plan.missedDoses) out.push({ id: null, text: spoken(line, "en"), lang: "en" });
      }
      for (const m of plan.medicines) {
        out.push({ id: m.id, text: m.name, lang: "en" });
        label(m.action, m.id);
        say(m.id, m.id, m.plain);
        // Printed doses stay in English on screen. Say one in another language only if it is just a number and unit.
        if (m.dose && m.action !== "stop" && (!translation || NUMBER_AND_UNIT.test(m.dose))) {
          label("dose", m.id);
          out.at(-1)!.text += ":";
          const lang = translation?.language ?? "en";
          out.push({ id: m.id, text: spoken(m.dose, lang), lang });
        }
        unsure(m);
      }
    },
    steps() {
      label("steps");
      for (const s of plan.steps) {
        say(s.id, s.id, s.text);
        unsure(s);
      }
    },
    appointments() {
      label("appointments");
      if (!plan.appointments.length) label("noAppointments");
      for (const a of plan.appointments) {
        say(a.id, a.id, a.plain);
        unsure(a);
      }
    },
    questions() {
      if (!plan.questions.length) return;
      label("questions");
      plan.questions.forEach((q, i) => say(`q${i + 1}`, `q${i + 1}`, q));
    },
  };

  if (what === "all") {
    label("notCareTeam");
    label("emergency");
  }
  if (translation) label("machineTranslated");
  if (plan.hasUnclearText) label("unclearText");
  if (what === "all") Object.values(sections).forEach((read) => read());
  else sections[what]();
  return out;
}

/** Joins the parts of one item, so a voice reads it as one thought instead of separate scraps. */
export function joinParts(parts: Speech[]): Speech[] {
  const out: Speech[] = [];
  for (const part of parts) {
    const last = out.at(-1);
    if (last && part.id !== null && last.id === part.id && last.lang === part.lang) {
      last.text += `${/[\p{P}]$/u.test(last.text) ? "" : "."} ${part.text}`;
    } else out.push({ ...part });
  }
  return out;
}

/**
 * Where the recording of a line of the sample plan is. The name comes from the words, so a changed
 * line can never play an old recording. tests/recordings.test.ts checks that each one exists.
 */
export function recordingUrl(text: string): string {
  let hash = 0x811c9dc5;
  for (const char of text) hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193) >>> 0;
  return `/voice/${hash.toString(16).padStart(8, "0")}.mp3`;
}
