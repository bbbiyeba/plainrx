"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { simplifyText, transcribePhoto } from "@/lib/client";
import { redact } from "@/lib/redact";
import { SAMPLE_TEXT } from "@/lib/sample";
import { MAX_TEXT, type Plan } from "@/lib/schema";
import { deletePlan, loadPlan, savePlan } from "@/lib/storage";
import { PlanView } from "./PlanView";

type Stage = "start" | "review" | "plan";
const MAX_PHOTOS = 6;

const noSubscribe = () => () => {};
const hasSavedPlan = () => loadPlan() !== null;

export function PlainRxApp({ demo }: { demo: boolean }) {
  const [stage, setStage] = useState<Stage>("start");
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [fromPhoto, setFromPhoto] = useState(false);
  const [removed, setRemoved] = useState(0);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const savedExists = useSyncExternalStore(noSubscribe, hasSavedPlan, () => false);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  // Move focus to the new screen's heading so screen readers announce it.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    heading.current?.focus();
    window.scrollTo(0, 0);
  }, [stage]);

  async function run(work: () => Promise<void>) {
    setError("");
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy("");
    }
  }

  function review(raw: string, photo: boolean) {
    const result = redact(raw);
    setText(result.text);
    setRemoved(result.removed);
    setFromPhoto(photo);
    setStage("review");
  }

  const readPhotos = () =>
    run(async () => {
      const pages: string[] = [];
      for (const [i, photo] of photos.entries()) {
        setBusy(`Reading photo ${i + 1} of ${photos.length}. This can take a minute.`);
        const page = await transcribePhoto(photo);
        if (!page.readable) {
          throw new Error(`Photo ${i + 1} is hard to read. Take it again in good light, with the page flat.`);
        }
        pages.push(page.text);
      }
      review(pages.join("\n\n"), true);
    });

  const makePlan = () =>
    run(async () => {
      setBusy("Making your plan. This can take a minute or two.");
      const result = await simplifyText(text);
      if (!result.plan) {
        throw new Error("This does not look like discharge papers. Check the text and try again.");
      }
      setPlan(result.plan);
      setDone({});
      setSavedAt(null);
      setStage("plan");
    });

  function toggleDone(key: string) {
    const next = { ...done, [key]: !done[key] };
    setDone(next);
    if (plan && savedAt !== null) setSaveFailed(!savePlan(plan, next, savedAt));
  }

  function toggleSave(on: boolean) {
    if (!plan) return;
    if (!on) {
      deletePlan();
      setSavedAt(null);
      setSaveFailed(false);
      return;
    }
    const now = Date.now();
    const ok = savePlan(plan, done, now);
    setSaveFailed(!ok);
    setSavedAt(ok ? now : null);
  }

  function openSaved() {
    const saved = loadPlan();
    if (!saved) return;
    setPlan(saved.plan);
    setDone(saved.done);
    setSavedAt(saved.savedAt);
    setStage("plan");
  }

  function startOver() {
    setText("");
    setPhotos([]);
    setPlan(null);
    setDone({});
    setSavedAt(null);
    setError("");
    setStage("start");
  }

  const status = (
    <>
      <p role="status" className={busy ? "busy" : undefined}>
        {busy}
      </p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </>
  );

  if (stage === "plan" && plan) {
    return (
      <PlanView
        plan={plan}
        done={done}
        onToggle={toggleDone}
        saved={savedAt !== null}
        saveFailed={saveFailed}
        onSave={toggleSave}
        onStartOver={startOver}
        headingRef={heading}
        demo={demo}
      />
    );
  }

  if (stage === "review") {
    return (
      <div className="stack">
        <h1 ref={heading} tabIndex={-1}>
          Check the words
        </h1>
        {demo ? (
          <p>
            Here you would compare the text with your papers and fix anything wrong before it is used. In this demo the
            text cannot be changed.
          </p>
        ) : fromPhoto ? (
          <p>
            This is what we read from your photo. <strong>Compare it with your papers.</strong> Look closely at medicine
            names, doses, and dates. Fix anything wrong. <code>[unclear]</code> marks words we could not read.
          </p>
        ) : (
          <p>This is what will be sent. Fix anything wrong, and take out anything you do not want to share.</p>
        )}
        {!demo && (
        <p className="hint">
          {removed > 0
            ? `We took out ${removed} item${removed === 1 ? "" : "s"} that looked like your name, birth date, or ID numbers.`
            : "We did not find a labeled name, birth date, or ID number to take out."}{" "}
          We can miss some, so please check.
        </p>
        )}
        <label htmlFor="review">Text from your papers</label>
        <textarea id="review" rows={16} value={text} onChange={(e) => setText(e.target.value)} disabled={!!busy} readOnly={demo} />
        {text.length > MAX_TEXT && (
          <p className="error">This is too long to do at once. Try one section at a time.</p>
        )}
        {status}
        <div className="row">
          <button
            type="button"
            className="button"
            onClick={makePlan}
            disabled={!!busy || text.trim().length < 20 || text.length > MAX_TEXT}
          >
            Make my plan
          </button>
          <button type="button" className="button secondary" onClick={() => setStage("start")} disabled={!!busy}>
            Go back
          </button>
        </div>
      </div>
    );
  }

  const savedButton = savedExists && (
    <button type="button" className="button secondary" onClick={openSaved}>
      Open my saved plan
    </button>
  );

  // The demo has no place to type, paste or upload, so real papers cannot be entered.
  if (demo) {
    return (
      <div className="stack">
        <h1 ref={heading} tabIndex={-1}>
          Try it with sample papers
        </h1>
        <p className="lead">
          These papers are made up. They have the short forms and hard words that real ones do.
        </p>
        <pre className="slip" tabIndex={0} role="region" aria-label="Sample discharge papers">
          {SAMPLE_TEXT}
        </pre>
        <div className="row">
          <button type="button" className="button" onClick={() => review(SAMPLE_TEXT, false)}>
            Use these papers
          </button>
          {savedButton}
        </div>
        <p className="hint">
          In the full version, this is where you add photos or paste your own text. That is turned off here so no one
          shares real health papers.
        </p>
      </div>
    );
  }

  return (
    <div className="stack">
      <h1 ref={heading} tabIndex={-1}>
        Your discharge papers, in plain words
      </h1>
      <p className="lead">
        Get simple steps, a medicine list, and reminders. You can read them in your own language, too.
      </p>
      {savedButton}

      <label className="check consent">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>
          I understand that my papers will be sent to an AI service to be read and rewritten, that it can make mistakes,
          and that PlainRx does not replace my care team.
        </span>
      </label>

      <section className="card">
        <h2>Take or choose photos</h2>
        <p>One photo for each page. Cover your name, birth date, and ID numbers first.</p>
        <label htmlFor="photos" className="sr-only">
          Photos of your papers
        </label>
        <input
          id="photos"
          type="file"
          accept="image/*"
          multiple
          disabled={!!busy}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            setPhotos(files.slice(0, MAX_PHOTOS));
            setError(files.length > MAX_PHOTOS ? `We can read ${MAX_PHOTOS} photos at a time. We kept the first ${MAX_PHOTOS}.` : "");
          }}
        />
        <button type="button" className="button" onClick={readPhotos} disabled={!consent || !photos.length || !!busy}>
          Read my photos
        </button>
      </section>

      <section className="card">
        <h2>Or paste the words</h2>
        <label htmlFor="paste">Text from your papers or patient portal</label>
        <textarea id="paste" rows={7} value={text} onChange={(e) => setText(e.target.value)} disabled={!!busy} />
        <div className="row">
          <button
            type="button"
            className="button"
            onClick={() => review(text, false)}
            disabled={!consent || text.trim().length < 20 || !!busy}
          >
            Next: check the words
          </button>
          <button type="button" className="button secondary" onClick={() => setText(SAMPLE_TEXT)} disabled={!!busy}>
            Use sample papers
          </button>
        </div>
      </section>
      {!consent && <p className="hint">Check the box above to go on.</p>}
      {status}
    </div>
  );
}
