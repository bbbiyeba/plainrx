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
  takenToday: "Taken today",
  translationFailed: "Some parts did not pass our translation check, so they are in English. Ask an interpreter about them.",
  hardToRead: "Some of this may still be hard to read. Ask your care team to go over it with you.",
  setReminders: "Set reminders",
  pickTimes:
    "You pick the times. If you do not know what times are best, ask your pharmacist. We make a calendar file with alerts for your phone or computer.",
  notDaily:
    "No reminder: this is not a set number of times every day, or your papers do not say. Ask your care team.",
  iChecked: "We were not sure about this one. I checked it with my care team.",
  timesADay: "Times a day",
  daysOfReminders: "Days of reminders",
  noEndDate:
    "Your papers do not say when to stop this medicine. Do not stop taking it just because the reminders end.",
  endDate: "This is how long your papers say to take it. If you already started, ask when your last day is.",
  time: "Time",
  visitTime: "Date and time (check against your papers)",
  showNames:
    "Show medicine and clinic names in my calendar. People who share your calendar, or see your lock screen, could read them.",
  getReminders: "Get my reminders",
  setAllTimes: "Set a different time for each dose of this medicine:",
  setOneTime: "Set at least one time first.",
  fileReady: "Your reminder file is ready. Open it to add them to your calendar, then check that they look right.",
  keepPlan: "Keep this plan",
  saveHere: "Save on this device. Anyone who can open this browser can read it. Turn this off to delete it.",
  saveFailed: "We could not save on this device. Print your plan to keep it.",
  print: "Print",
  startOver: "Start over",
  readAll: "Read my plan aloud",
  readAloud: "Read aloud",
  stopReading: "Stop reading",
  readFailed: "The reading stopped early. Please try again, or read the plan on the screen.",
  noVoice: "This device has no built-in voice for this language, so we cannot read your plan aloud.",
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
