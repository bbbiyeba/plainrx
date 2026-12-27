import type { Appointment, Medicine } from "./schema";

export const DEFAULT_DAYS = 30;

/** Why a medicine cannot have a reminder, or null if it can. */
export function reminderBlock(med: Medicine, confirmed: boolean): "stopped" | "not_daily" | "needs_check" | null {
  if (med.action === "stop") return "stopped";
  if (med.schedule !== "daily" || med.timesPerDay === null || med.timesPerDay < 1 || med.timesPerDay > 6) {
    return "not_daily";
  }
  if (med.flags.length > 0 && !confirmed) return "needs_check";
  return null;
}

export interface MedicineReminder {
  medicine: Medicine;
  times: string[];
}

export interface AppointmentReminder {
  appointment: Appointment;
  /** Local "YYYY-MM-DDTHH:MM", checked by the patient. */
  at: string;
}

const escapeText = (s: string) => s.replace(/\\/g, "\\\\").replace(/([;,])/g, "\\$1").replace(/\r?\n/g, "\\n");

/** RFC 5545 lines are at most 75 bytes; continuation lines start with a space. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  let out = "";
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) {
      out += "\r\n ";
      size = 1;
    }
    out += char;
    size += bytes;
  }
  return out;
}

const pad = (n: number) => String(n).padStart(2, "0");
const localStamp = (d: Date) =>
  `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const utcStamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");

const alarm = (trigger: string, text: string) => [
  "BEGIN:VALARM",
  "ACTION:DISPLAY",
  `TRIGGER:${trigger}`,
  `DESCRIPTION:${escapeText(text)}`,
  "END:VALARM",
];

/**
 * Calendar file with alarms. Times have no zone, so they follow the phone's clock.
 * Unless showDetails is on, no medicine or clinic names are included, because
 * calendars often sync to other people and services.
 */
export function buildCalendar(
  medicines: MedicineReminder[],
  appointments: AppointmentReminder[],
  options: { showDetails: boolean; now?: Date; uid?: () => string },
): string {
  const now = options.now ?? new Date();
  const uid = options.uid ?? (() => crypto.randomUUID());
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//PlainRx//Reminders//EN", "CALSCALE:GREGORIAN"];

  const event = (start: Date, minutes: number, title: string, details: string, rest: string[]) => {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${uid()}@plainrx`,
      `DTSTAMP:${utcStamp(now)}`,
      `DTSTART:${localStamp(start)}`,
      `DURATION:PT${minutes}M`,
      `SUMMARY:${escapeText(title)}`,
      `DESCRIPTION:${escapeText(details)}`,
      "CLASS:PRIVATE",
      ...rest,
      "END:VEVENT",
    );
  };

  for (const { medicine, times } of medicines) {
    for (const time of new Set(times.filter(Boolean))) {
      const [hour, minute] = time.split(":").map(Number) as [number, number];
      const start = new Date(now);
      start.setHours(hour, minute, 0, 0);
      if (start <= now) start.setDate(start.getDate() + 1);
      const title = options.showDetails ? `Take ${medicine.name}` : "Medicine reminder";
      const details = options.showDetails
        ? `${medicine.dose ?? ""} ${medicine.directions ?? ""}\nCheck your papers or ask your care team if unsure.`.trim()
        : "Open your PlainRx list or your papers for details.";
      event(start, 10, title, details, [
        `RRULE:FREQ=DAILY;COUNT=${medicine.durationDays ?? DEFAULT_DAYS}`,
        ...alarm("PT0M", title),
      ]);
    }
  }

  for (const { appointment, at } of appointments) {
    const start = new Date(at);
    if (Number.isNaN(start.getTime())) continue;
    const title = options.showDetails ? `Visit: ${appointment.who}` : "Health appointment";
    const details = options.showDetails ? (appointment.where ?? "") : "Open your PlainRx list or your papers for details.";
    event(start, 60, title, details, [...alarm("-P1D", title), ...alarm("-PT2H", title)]);
  }

  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
