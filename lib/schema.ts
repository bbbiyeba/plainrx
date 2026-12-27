import { z } from "zod";

export const MAX_TEXT = 30_000;

/* ---------- What the model returns ---------- */

const sourced = {
  quote: z
    .string()
    .describe("One continuous passage copied character for character from the papers that supports this item."),
  unsure: z.boolean().describe("True if anything about this item is unclear, conflicting, or a guess."),
  unsureReason: z.string().nullable().describe("If unsure, one short plain sentence saying why. Otherwise null."),
};

export const draftStep = z.object({
  text: z.string().describe("One action in plain words, about 6th-grade reading level."),
  ...sourced,
});

export const draftMedicine = z.object({
  name: z.string().describe("Medicine name exactly as printed."),
  dose: z.string().nullable().describe("Strength or amount exactly as printed, or null if not printed."),
  directions: z.string().nullable().describe("How and when to take it exactly as printed, or null."),
  action: z.enum(["start", "continue", "change", "stop", "unclear"]),
  plain: z.string().describe("One or two plain sentences saying how to take it, or to stop it."),
  schedule: z
    .enum(["daily", "as_needed", "other"])
    .describe("daily = same times every day. other = weekly, every other day, tapering, one time, or not stated."),
  timesPerDay: z.number().nullable().describe("Only when the papers state it. Otherwise null."),
  durationDays: z.number().nullable().describe("Only when the papers state how long. Otherwise null."),
  ...sourced,
});

export const draftAppointment = z.object({
  who: z.string().describe("Clinic, doctor, or test, as printed."),
  when: z.string().nullable().describe("Date and time exactly as printed, or null."),
  date: z.string().nullable().describe("YYYY-MM-DD only if day, month and year are all printed. Otherwise null."),
  time: z.string().nullable().describe("24-hour HH:MM only if a time is printed. Otherwise null."),
  where: z.string().nullable().describe("Place or phone number as printed, or null."),
  plain: z.string().describe("One plain sentence saying what the patient needs to do."),
  ...sourced,
});

export const draftPlan = z.object({
  isDischargePaper: z.boolean().describe("False if this is not medical care instructions for a patient."),
  steps: z.array(draftStep),
  medicines: z.array(draftMedicine),
  appointments: z.array(draftAppointment),
  warningSigns: z.array(draftStep),
  questions: z.array(z.string()).describe("Short questions the patient should ask the care team about unclear items."),
});

export type DraftPlan = z.infer<typeof draftPlan>;

export const transcription = z.object({
  text: z.string().describe("Every printed or written word, in reading order. Use [unclear] for anything unreadable."),
  readable: z.boolean().describe("False if the photo is too blurry, dark, or cut off to use."),
});

export const translatedItems = z.object({
  items: z.array(z.object({ id: z.string(), text: z.string() })),
});

/* ---------- What the app shows, after checks ---------- */

export type FlagCode =
  | "model_unsure"
  | "quote_not_found"
  | "number_mismatch"
  | "name_mismatch"
  | "dose_missing"
  | "schedule_unclear"
  | "date_mismatch"
  | "date_missing"
  | "unclear_text";

export interface Checked {
  id: string;
  flags: FlagCode[];
}

export type Step = z.infer<typeof draftStep> & Checked;
export type Medicine = z.infer<typeof draftMedicine> & Checked;
export type Appointment = z.infer<typeof draftAppointment> & Checked;

export interface Plan {
  steps: Step[];
  medicines: Medicine[];
  appointments: Appointment[];
  warningSigns: Step[];
  questions: string[];
  /** Doses printed in the papers that no medicine or step accounts for. */
  missedDoses: string[];
  hasUnclearText: boolean;
  readingGrade: number;
}

/* ---------- Requests ---------- */

export const simplifyRequest = z.object({ text: z.string().trim().min(20).max(MAX_TEXT) });

export const transcribeRequest = z.object({
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  data: z.base64().min(100),
});

export const translateRequest = z.object({
  language: z.string().max(20),
  items: z
    .array(
      z.object({
        id: z.string().min(1).max(60),
        text: z.string().max(3_000),
        keep: z.string().max(200).optional(),
      }),
    )
    .max(300)
    .refine((items) => items.reduce((n, i) => n + i.text.length, 0) <= 60_000, "Too much text"),
});

export type TranslateItem = z.infer<typeof translateRequest>["items"][number];

export interface Translation {
  language: string;
  text: Record<string, string>;
  /** Items whose translation failed a check. The app shows the English with a warning. */
  failed: string[];
}
