"use client";

import { useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { translateItems } from "@/lib/client";
import { FLAG_LABELS, LABELS, type LabelKey } from "@/lib/labels";
import { DEMO_LANGUAGE, isRtl, LANGUAGES } from "@/lib/languages";
import type { Checked, Plan, Translation } from "@/lib/schema";
import { shownFlags, type Reading, type SectionId } from "@/lib/speech";
import { planItems } from "@/lib/translate";
import { Reminders } from "./Reminders";
import { useReadAloud } from "./useReadAloud";

interface Props {
  plan: Plan;
  done: Record<string, boolean>;
  onToggle: (key: string) => void;
  saved: boolean;
  saveFailed: boolean;
  onSave: (on: boolean) => void;
  onStartOver: () => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
  demo: boolean;
}

// Daily ticks must clear at midnight, even if the page stays open.
const today = () => new Date().toLocaleDateString("en-CA");
function watchDay(changed: () => void) {
  const timer = setInterval(changed, 30_000);
  document.addEventListener("visibilitychange", changed);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", changed);
  };
}

export function PlanView({ plan, done, onToggle, saved, saveFailed, onSave, onStartOver, headingRef, demo }: Props) {
  const [translation, setTranslation] = useState<Translation | null>(null);
  const [language, setLanguage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const day = useSyncExternalStore(watchDay, today, () => "");

  const voice = useReadAloud(plan, translation, demo);

  async function chooseLanguage(code: string) {
    voice.stop();
    setLanguage(code);
    setError("");
    setTranslation(null);
    if (!code) return;
    setBusy(true);
    try {
      setTranslation(await translateItems(code, planItems(plan)));
    } catch (e) {
      setLanguage("");
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const lang = translation?.language;
  const local = lang ? { lang, dir: isRtl(lang) ? "rtl" : "ltr" } : {};

  /** The translated text, or English when there is none. Safety text shows both. */
  const say = (id: string, english: string, both = false): ReactNode => {
    const translated = translation?.text[id];
    if (!translated) return <span lang="en" dir="ltr">{english}</span>;
    return (
      <>
        <span {...local}>{translated}</span>
        {both && (
          <span className="english" lang="en" dir="ltr">
            {english}
          </span>
        )}
      </>
    );
  };
  const label = (key: LabelKey, both = false) => say(`label.${key}`, LABELS[key], both);

  const unsure = (item: Checked & { unsureReason: string | null }) =>
    item.flags.length > 0 && (
      <div className="unsure">
        <strong>{label("notSure")}</strong>
        <ul>
          {item.unsureReason && <li>{say(`${item.id}.why`, item.unsureReason, true)}</li>}
          {shownFlags(item).map((f) => (
            <li key={f}>{say(`flag.${f}`, FLAG_LABELS[f])}</li>
          ))}
        </ul>
      </div>
    );

  const printed = (quote: string) => (
    <details>
      <summary>{label("printed")}</summary>
      <blockquote lang="en" dir="ltr">
        {quote}
      </blockquote>
    </details>
  );

  const readButton = (what: Reading, title: LabelKey) =>
    voice.canRead && (
      <button
        type="button"
        className="button secondary read"
        aria-describedby={what === "all" ? undefined : `title-${what}`}
        onClick={() => voice.toggle(what)}
      >
        {label(voice.reading === what ? "stopReading" : title)}
      </button>
    );

  const title = (section: SectionId) => (
    <div className="card-head">
      <h2 id={`title-${section}`} {...local}>
        {label(section)}
      </h2>
      {readButton(section, "readAloud")}
    </div>
  );

  /** Marks the item being read, so people can follow along. */
  const mark = (id: string) => (voice.itemId === id ? "reading" : undefined);

  const tick = (key: string, name: string, text: ReactNode) => (
    <label className="check" key={key}>
      <input type="checkbox" checked={!!done[key]} onChange={() => onToggle(key)} aria-label={name || undefined} />
      <span>{text}</span>
    </label>
  );

  return (
    <div className="stack plan">
      <h1 ref={headingRef} tabIndex={-1}>
        Your plan
      </h1>

      <div className="notice" {...local}>
        <p>{label("notCareTeam", true)}</p>
        <p>
          <strong>{label("emergency", true)}</strong>
        </p>
      </div>

      <div className="tools">
        <label htmlFor="language">Language / Idioma / 语言 / اللغة</label>
        <select id="language" value={language} onChange={(e) => chooseLanguage(e.target.value)} disabled={busy}>
          <option value="">English</option>
          {LANGUAGES.filter((l) => !demo || l.code === DEMO_LANGUAGE).map((l) => (
            <option key={l.code} value={l.code} lang={l.code}>
              {l.name} ({l.english})
            </option>
          ))}
        </select>
        {demo && <p className="hint">The demo has Spanish. The full version is built for {LANGUAGES.length} languages.</p>}
        <p role="status" className={busy ? "busy" : undefined}>
          {busy ? "Translating. This can take a minute." : ""}
        </p>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {readButton("all", "readAll")}
        {!voice.canRead && !busy && <p className="hint">{label("noVoice", true)}</p>}
        {voice.failed && (
          <p role="alert" className="error">
            {label("readFailed", true)}
          </p>
        )}
      </div>

      {translation && (
        <div className="unsure">
          <p>{label("machineTranslated", true)}</p>
          {translation.failed.length > 0 && (
            <p>{label("translationFailed", true)}</p>
          )}
        </div>
      )}

      {plan.hasUnclearText && <p className="unsure">{label("unclearText", true)}</p>}

      <section className="card help">
        {title("warningSigns")}
        {plan.warningSigns.length ? (
          <ul>
            {plan.warningSigns.map((w) => (
              <li key={w.id} className={mark(w.id)}>
                {say(w.id, w.text, true)}
                {unsure(w)}
                {printed(w.quote)}
              </li>
            ))}
          </ul>
        ) : (
          <p>{label("noWarningSigns", true)}</p>
        )}
      </section>

      <section className="card">
        {title("medicines")}
        <p>{label(plan.medicines.length ? "compare" : "noMedicines", true)}</p>
        {plan.missedDoses.length > 0 && (
          <div className="unsure">
            <strong>{label("missedDoses", true)}</strong>
            <ul lang="en" dir="ltr">
              {plan.missedDoses.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        )}
        {plan.medicines.map((m) => (
          <article key={m.id} className={`item ${m.action} ${mark(m.id) ?? ""}`}>
            <p className="tag" {...local}>
              {label(m.action, m.action === "stop")}
            </p>
            <h3 lang="en" dir="ltr">
              {m.name}
            </h3>
            <p className="main">{say(m.id, m.plain, true)}</p>
            {unsure(m)}
            {m.action !== "stop" && (
              <dl>
                <div>
                  <dt>{label("dose")}</dt>
                  <dd>{m.dose ? <span lang="en" dir="ltr">{m.dose}</span> : label("notPrinted")}</dd>
                </div>
                <div>
                  <dt>{label("directions")}</dt>
                  <dd>{m.directions ? <span lang="en" dir="ltr">{m.directions}</span> : label("notPrinted")}</dd>
                </div>
              </dl>
            )}
            {m.timesPerDay !== null && m.flags.length === 0 && (
              <fieldset className="doses">
                <legend>{label("takenToday")}</legend>
                {Array.from({ length: Math.min(m.timesPerDay, 6) }, (_, i) =>
                  tick(`${day}:${m.id}:${i}`, `${m.name}, dose ${i + 1} of ${m.timesPerDay} today`, i + 1),
                )}
              </fieldset>
            )}
            {printed(m.quote)}
          </article>
        ))}
      </section>

      <section className="card">
        {title("steps")}
        <ol className="steps">
          {plan.steps.map((s) => (
            <li key={s.id} className={mark(s.id)}>
              {tick(s.id, "", say(s.id, s.text, true))}
              {unsure(s)}
              {printed(s.quote)}
            </li>
          ))}
        </ol>
      </section>

      <section className="card">
        {title("appointments")}
        {!plan.appointments.length && <p>{label("noAppointments", true)}</p>}
        {plan.appointments.map((a) => (
          <article key={a.id} className={`item ${mark(a.id) ?? ""}`}>
            <h3 lang="en" dir="ltr">
              {a.who}
            </h3>
            {tick(a.id, "", say(a.id, a.plain, true))}
            <p lang="en" dir="ltr">
              {[a.when, a.where].filter(Boolean).join(" · ")}
            </p>
            {unsure(a)}
            {printed(a.quote)}
          </article>
        ))}
      </section>

      {plan.questions.length > 0 && (
        <section className="card">
          {title("questions")}
          <ul>
            {plan.questions.map((q, i) => (
              <li key={i} className={mark(`q${i + 1}`)}>{say(`q${i + 1}`, q, true)}</li>
            ))}
          </ul>
        </section>
      )}

      <Reminders plan={plan} label={label} />

      <section className="card no-print">
        <h2 {...local}>{label("keepPlan")}</h2>
        <label className="check">
          <input type="checkbox" checked={saved} onChange={(e) => onSave(e.target.checked)} />
          <span>{label("saveHere", true)}</span>
        </label>
        {saveFailed && (
          <p role="alert" className="error">
            {label("saveFailed", true)}
          </p>
        )}
        <div className="row">
          <button type="button" className="button secondary" onClick={() => window.print()}>
            {label("print")}
          </button>
          <button type="button" className="button secondary" onClick={onStartOver}>
            {label("startOver")}
          </button>
        </div>
        {plan.readingGrade > 8 && (
          <p className="hint">{label("hardToRead")}</p>
        )}
      </section>
    </div>
  );
}
