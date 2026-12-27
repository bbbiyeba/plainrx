import type { DraftPlan } from "./schema";

/** Made-up papers for demos and tests. Not a real patient. */
export const SAMPLE_TEXT = `DISCHARGE INSTRUCTIONS - SAMPLE (NOT A REAL PATIENT)
Reason for stay: community-acquired pneumonia

MEDICATIONS
START amoxicillin 500 mg capsule, 1 capsule PO TID for 7 days
CONTINUE lisinopril 10 mg tablet, take 1 tablet by mouth once daily
START albuterol inhaler 2 puffs every 4-6 hours as needed for wheezing
STOP ibuprofen 400 mg
Prednisone taper: take as directed

ACTIVITY AND DIET
Ambulate as tolerated. Avoid strenuous exertion for 2 weeks.
Maintain adequate hydration, 6 to 8 glasses of fluid daily unless restricted.

FOLLOW-UP
Primary care, Dr. Rivera: Tuesday, March 9, 2027 at 2:30 PM, 555-0142
Chest X-ray in 6 weeks. Call radiology to schedule.

RETURN TO THE EMERGENCY DEPARTMENT FOR
Worsening dyspnea, chest pain, or fever greater than 101.5 F`;

const sure = { unsure: false, unsureReason: null };

export const SAMPLE_DRAFT: DraftPlan = {
  isDischargePaper: true,
  steps: [
    { text: "Walk around as much as feels OK.", quote: "Ambulate as tolerated.", ...sure },
    { text: "Do not do hard exercise or heavy work for 2 weeks.", quote: "Avoid strenuous exertion for 2 weeks.", ...sure },
    {
      text: "Drink 6 to 8 glasses of fluid a day, unless you were told to drink less.",
      quote: "Maintain adequate hydration, 6 to 8 glasses of fluid daily unless restricted.",
      ...sure,
    },
  ],
  medicines: [
    {
      name: "amoxicillin", dose: "500 mg", directions: "1 capsule PO TID for 7 days", action: "start",
      plain: "Take 1 capsule of amoxicillin by mouth 3 times a day for 7 days.",
      schedule: "daily", timesPerDay: 3, durationDays: 7,
      quote: "START amoxicillin 500 mg capsule, 1 capsule PO TID for 7 days", ...sure,
    },
    {
      name: "lisinopril", dose: "10 mg", directions: "take 1 tablet by mouth once daily", action: "continue",
      plain: "Take 1 tablet of lisinopril by mouth once a day.",
      schedule: "daily", timesPerDay: 1, durationDays: null,
      quote: "CONTINUE lisinopril 10 mg tablet, take 1 tablet by mouth once daily", ...sure,
    },
    {
      name: "albuterol inhaler", dose: "2 puffs", directions: "every 4-6 hours as needed for wheezing", action: "start",
      plain: "Take 2 puffs of the albuterol inhaler if you wheeze. Wait 4 to 6 hours before you use it again.",
      schedule: "as_needed", timesPerDay: null, durationDays: null,
      quote: "START albuterol inhaler 2 puffs every 4-6 hours as needed for wheezing", ...sure,
    },
    {
      name: "ibuprofen", dose: "400 mg", directions: null, action: "stop",
      plain: "Stop taking ibuprofen.",
      schedule: "other", timesPerDay: null, durationDays: null,
      quote: "STOP ibuprofen 400 mg", ...sure,
    },
    {
      name: "Prednisone", dose: null, directions: "take as directed", action: "unclear",
      plain: "Your papers list prednisone but do not say how much to take. Ask before you take it.",
      schedule: "other", timesPerDay: null, durationDays: null,
      quote: "Prednisone taper: take as directed",
      unsure: true, unsureReason: "The papers do not say how much prednisone to take or when.",
    },
  ],
  appointments: [
    {
      who: "Dr. Rivera", when: "Tuesday, March 9, 2027 at 2:30 PM", date: "2027-03-09", time: "14:30", where: "555-0142",
      plain: "See Dr. Rivera on Tuesday, March 9, 2027 at 2:30 PM.",
      quote: "Primary care, Dr. Rivera: Tuesday, March 9, 2027 at 2:30 PM, 555-0142", ...sure,
    },
    {
      who: "Chest X-ray", when: "in 6 weeks", date: null, time: null, where: null,
      plain: "Call radiology to set up a chest X-ray in 6 weeks.",
      quote: "Chest X-ray in 6 weeks. Call radiology to schedule.", ...sure,
    },
  ],
  warningSigns: [
    { text: "It gets harder to breathe.", quote: "Worsening dyspnea", ...sure },
    { text: "Your chest hurts.", quote: "chest pain", ...sure },
    { text: "Your fever goes above 101.5 F.", quote: "fever greater than 101.5 F", ...sure },
  ],
  questions: ["How much prednisone should I take, and for how long?"],
};
