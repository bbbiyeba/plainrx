import type { FlagCode } from "./schema";

/** Text on the plan screen. The server translates these along with the plan. */
export const LABELS = {
  notCareTeam:
    "PlainRx is a reading helper. It does not replace your care team. It can make mistakes. Always follow your papers and your care team.",
  emergency: "If you think this is an emergency, call 911 now.",
  machineTranslated:
    "A computer made this translation. No human translator has checked it. Ask your care team for an interpreter. You have a right to ask for one.",
  warningSigns: "When to get help",
  noWarningSigns: "We did not find a list of warning signs in your papers. Ask your care team what to watch for.",
  steps: "What to do",
  medicines: "Your medicines",
  noMedicines: "We did not find any medicines in your papers. If you expected some, call your care team.",
  appointments: "Your visits",
  noAppointments: "We did not find any follow-up visits. Ask your care team if you need one.",
  questions: "Questions to ask your care team",
  printed: "Your papers say",
  dose: "Dose",
  directions: "Directions",
  notPrinted: "Not found in your papers",
  start: "New: start taking",
  continue: "Keep taking",
  change: "Changed",
  stop: "STOP taking",
  unclear: "Ask first",
  notSure: "We are not sure about this. Check with your care team.",
  missedDoses: "These lines in your papers have a dose, but we did not use them in your list. Read them on your papers:",
  unclearText: "Some words in your photo could not be read. This plan may be missing something.",
  compare: "Check this list against your papers. Something could be missing.",
} as const;

export type LabelKey = keyof typeof LABELS;

export const FLAG_LABELS: Record<FlagCode, string> = {
  model_unsure: "This part of your papers was not clear.",
  quote_not_found: "We could not match this to the words in your papers.",
  number_mismatch: "A number or word here does not match your papers.",
  name_mismatch: "The name here does not match your papers.",
  dose_missing: "Your papers do not show a dose for this medicine.",
  schedule_unclear: "We could not tell how many times a day to take this.",
  date_mismatch: "The date or time does not match your papers.",
  date_missing: "Your papers do not show a full date and time.",
  unclear_text: "Some words here could not be read.",
};
