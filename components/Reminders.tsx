"use client";

import { useState, type ReactNode } from "react";
import { buildCalendar, DEFAULT_DAYS, reminderBlock } from "@/lib/reminders";
import type { LabelKey } from "@/lib/labels";
import type { Plan } from "@/lib/schema";

interface Props {
  plan: Plan;
  /** Label text in the chosen language, with the English below it when "both" is true. */
  label: (key: LabelKey, both?: boolean) => ReactNode;
}

type Message = { key: "setAllTimes"; name: string } | { key: "setOneTime" } | { key: "fileReady"; medicines: number; visits: number };

export function Reminders({ plan, label }: Props) {
  const [times, setTimes] = useState<Record<string, string[]>>({});
  const [confirmed, setConfirmed] = useState<Record<string, boolean>>({});
  const [visits, setVisits] = useState<Record<string, string>>(() =>
    Object.fromEntries(plan.appointments.map((a) => [a.id, a.date && a.time ? `${a.date}T${a.time}` : ""])),
  );
  const [showDetails, setShowDetails] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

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
        setMessage({ key: "setAllTimes", name: medicine.name });
        return;
      }
      medicines.push({ medicine, times: filled });
    }
    const appointments = plan.appointments
      .filter((a) => visits[a.id] && (!a.flags.length || confirmed[a.id]))
      .map((appointment) => ({ appointment, at: visits[appointment.id]! }));
    if (!medicines.length && !appointments.length) {
      setMessage({ key: "setOneTime" });
      return;
    }

    const file = new Blob([buildCalendar(medicines, appointments, { showDetails })], { type: "text/calendar" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "reminders.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setMessage({ key: "fileReady", medicines: medicines.length, visits: appointments.length });
  }

  const confirmBox = (id: string) => (
    <label className="check">
      <input
        type="checkbox"
        checked={!!confirmed[id]}
        onChange={(e) => setConfirmed((c) => ({ ...c, [id]: e.target.checked }))}
      />
      <span>{label("iChecked", true)}</span>
    </label>
  );

  return (
    <section className="card no-print">
      <h2>{label("setReminders")}</h2>
      <p>{label("pickTimes", true)}</p>

      {plan.medicines
        .filter((m) => m.action !== "stop")
        .map((m) => {
          const block = reminderBlock(m, !!confirmed[m.id]);
          const days = m.durationDays ?? DEFAULT_DAYS;
          return (
            <fieldset key={m.id} className="item">
              <legend>{m.name}</legend>
              {block === "not_daily" && <p className="hint">{label("notDaily", true)}</p>}
              {block !== "not_daily" && m.flags.length > 0 && confirmBox(m.id)}
              {block === null && (
                <>
                  <p>
                    {label("timesADay")}: {m.timesPerDay} · {label("daysOfReminders")}: {days}
                  </p>
                  <p className="hint">{label(m.durationDays === null ? "noEndDate" : "endDate", true)}</p>
                  <div className="row">
                    {Array.from({ length: m.timesPerDay! }, (_, i) => (
                      <label key={i}>
                        {label("time")} {i + 1}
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
              {label("visitTime")}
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
        <span>{label("showNames", true)}</span>
      </label>
      <button type="button" className="button" onClick={download}>
        {label("getReminders")}
      </button>
      <div
        role={message?.key === "fileReady" ? "status" : "alert"}
        className={message && message.key !== "fileReady" ? "error" : undefined}
      >
        {message && (
          <p>
            {label(message.key, true)}
            {message.key === "setAllTimes" && <span lang="en"> {message.name}</span>}
          </p>
        )}
        {message?.key === "fileReady" && (
          <p>
            {label("medicines")}: {message.medicines} · {label("appointments")}: {message.visits}
          </p>
        )}
      </div>
    </section>
  );
}
