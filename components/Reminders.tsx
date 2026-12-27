"use client";

import { useState } from "react";
import { buildCalendar, DEFAULT_DAYS, reminderBlock } from "@/lib/reminders";
import type { Plan } from "@/lib/schema";

const NOT_DAILY =
  "No reminder: this is not a set number of times every day, or your papers do not say. Ask your care team.";

export function Reminders({ plan }: { plan: Plan }) {
  const [times, setTimes] = useState<Record<string, string[]>>({});
  const [confirmed, setConfirmed] = useState<Record<string, boolean>>({});
  const [visits, setVisits] = useState<Record<string, string>>(() =>
    Object.fromEntries(plan.appointments.map((a) => [a.id, a.date && a.time ? `${a.date}T${a.time}` : ""])),
  );
  const [showDetails, setShowDetails] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const setTime = (id: string, index: number, value: string) =>
    setTimes((all) => {
      const next = [...(all[id] ?? [])];
      next[index] = value;
      return { ...all, [id]: next };
    });

  function download() {
    const medicines = [];
    for (const medicine of plan.medicines) {
      if (reminderBlock(medicine, !!confirmed[medicine.id])) continue;
      const filled = (times[medicine.id] ?? []).filter(Boolean);
      if (!filled.length) continue;
      // Half-set reminders could lead someone to skip a dose.
      if (new Set(filled).size !== medicine.timesPerDay) {
        setMessage({ ok: false, text: `Set ${medicine.timesPerDay} different times for ${medicine.name}.` });
        return;
      }
      medicines.push({ medicine, times: filled });
    }
    const appointments = plan.appointments
      .filter((a) => visits[a.id] && (!a.flags.length || confirmed[a.id]))
      .map((appointment) => ({ appointment, at: visits[appointment.id]! }));
    if (!medicines.length && !appointments.length) {
      setMessage({ ok: false, text: "Set at least one time first." });
      return;
    }

    const file = new Blob([buildCalendar(medicines, appointments, { showDetails })], { type: "text/calendar" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "reminders.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setMessage({
      ok: true,
      text: `Your file has reminders for ${medicines.length} medicine(s) and ${appointments.length} visit(s). Open it to add them to your calendar, then check that they look right.`,
    });
  }

  const confirmBox = (id: string) => (
    <label className="check">
      <input
        type="checkbox"
        checked={!!confirmed[id]}
        onChange={(e) => setConfirmed((c) => ({ ...c, [id]: e.target.checked }))}
      />
      <span>We were not sure about this one. I checked it with my care team.</span>
    </label>
  );

  return (
    <section className="card no-print">
      <h2>Set reminders</h2>
      <p>
        You pick the times. If you do not know what times are best, ask your pharmacist. We make a calendar file with
        alerts for your phone or computer.
      </p>

      {plan.medicines
        .filter((m) => m.action !== "stop")
        .map((m) => {
          const block = reminderBlock(m, !!confirmed[m.id]);
          const days = m.durationDays ?? DEFAULT_DAYS;
          return (
            <fieldset key={m.id} className="item">
              <legend>{m.name}</legend>
              {block === "not_daily" && <p className="hint">{NOT_DAILY}</p>}
              {block !== "not_daily" && m.flags.length > 0 && confirmBox(m.id)}
              {block === null && (
                <>
                  <p className="hint">
                    {m.timesPerDay} time(s) a day. Reminders stop after {days} days
                    {m.durationDays === null
                      ? ". Your papers do not say when to stop, so do not stop taking it just because reminders end."
                      : ", as your papers say. If you already started, ask when your last day is."}
                  </p>
                  <div className="row">
                    {Array.from({ length: m.timesPerDay! }, (_, i) => (
                      <label key={i}>
                        Time {i + 1}
                        <input
                          type="time"
                          value={times[m.id]?.[i] ?? ""}
                          onChange={(e) => setTime(m.id, i, e.target.value)}
                        />
                      </label>
                    ))}
                  </div>
                </>
              )}
            </fieldset>
          );
        })}

      {plan.appointments.map((a) => (
        <fieldset key={a.id} className="item">
          <legend>{a.who}</legend>
          {a.flags.length > 0 && confirmBox(a.id)}
          {(!a.flags.length || confirmed[a.id]) && (
            <label>
              Date and time (check against your papers)
              <input
                type="datetime-local"
                value={visits[a.id] ?? ""}
                onChange={(e) => setVisits((v) => ({ ...v, [a.id]: e.target.value }))}
              />
            </label>
          )}
        </fieldset>
      ))}

      <label className="check">
        <input type="checkbox" checked={showDetails} onChange={(e) => setShowDetails(e.target.checked)} />
        <span>
          Show medicine and clinic names in my calendar. People who share your calendar, or see your lock screen, could
          read them.
        </span>
      </label>
      <button type="button" className="button" onClick={download}>
        Get my reminders
      </button>
      <p role={message?.ok ? "status" : "alert"} className={message && !message.ok ? "error" : undefined}>
        {message?.text}
      </p>
    </section>
  );
}
