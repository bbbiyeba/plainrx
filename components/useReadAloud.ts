"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Plan, Translation } from "@/lib/schema";
import { pickVoice, speechFor, type Reading } from "@/lib/speech";

const NONE: readonly SpeechSynthesisVoice[] = [];
let voices = NONE;

/** Some phones accept speech and then never start it. */
const START_LIMIT_MS = 5_000;

/** Browsers load their voices late, and some have none. */
function watchVoices(changed: () => void) {
  const synth = window.speechSynthesis as SpeechSynthesis | undefined;
  if (!synth) return () => {};
  const refresh = () => {
    voices = synth.getVoices();
    changed();
  };
  refresh();
  synth.addEventListener?.("voiceschanged", refresh);
  return () => synth.removeEventListener?.("voiceschanged", refresh);
}

export function useReadAloud(plan: Plan, translation: Translation | null) {
  const available = useSyncExternalStore(watchVoices, () => voices, () => NONE);
  const [reading, setReading] = useState<Reading | null>(null);
  const [itemId, setItemId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  // The browser can drop speech that nothing points to. It also tells late events from an earlier run apart.
  const queue = useRef<SpeechSynthesisUtterance[]>([]);
  const startTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const voice = pickVoice(available, translation?.language ?? "en");

  function silence() {
    queue.current = [];
    clearTimeout(startTimer.current);
    window.speechSynthesis?.cancel();
  }

  function stop() {
    silence();
    setReading(null);
    setItemId(null);
  }

  function fail() {
    stop();
    setFailed(true);
  }

  function start(what: Reading) {
    silence();
    setFailed(false);
    setReading(what);
    setItemId(null);
    const run = speechFor(plan, translation, what).map(({ id, text, lang }) => {
      const part = new SpeechSynthesisUtterance(text);
      // Never leave the choice to the browser: its default may be a voice that sends the words away.
      part.voice = pickVoice(available, lang) ?? voice;
      part.lang = part.voice?.lang ?? lang;
      part.rate = 0.9;
      part.onstart = () => {
        if (queue.current !== run) return;
        clearTimeout(startTimer.current);
        setItemId(id);
      };
      part.onerror = () => queue.current === run && fail();
      return part;
    });
    run.at(-1)!.onend = () => queue.current === run && stop();
    queue.current = run;
    startTimer.current = setTimeout(() => queue.current === run && fail(), START_LIMIT_MS);
    for (const part of run) window.speechSynthesis.speak(part);
  }

  // Speech outlives the page unless it is stopped.
  useEffect(() => {
    window.addEventListener("pagehide", silence);
    return () => {
      window.removeEventListener("pagehide", silence);
      silence();
    };
  }, []);

  // Phones go dark after a few seconds without a touch, and some stop talking when they do.
  // Keep the screen on, and if speech was cut off while the page was hidden, say so.
  const active = reading !== null;
  useEffect(() => {
    if (!active) return;
    let lock: WakeLockSentinel | undefined;
    let ended = false;
    let check: ReturnType<typeof setTimeout> | undefined;
    const stayAwake = async () => {
      try {
        const got = await navigator.wakeLock?.request("screen");
        if (ended) await got?.release();
        else lock = got;
      } catch {
        // Not allowed, such as in low power mode. Reading still works.
      }
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      void stayAwake();
      const synth = window.speechSynthesis;
      if (synth.paused) synth.resume();
      clearTimeout(check);
      check = setTimeout(() => {
        if (synth.speaking || synth.pending) return;
        silence();
        setReading(null);
        setItemId(null);
        setFailed(true);
      }, 1_000);
    };
    void stayAwake();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      ended = true;
      clearTimeout(check);
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release().catch(() => {});
    };
  }, [active]);

  return {
    canRead: voice !== null,
    reading,
    itemId,
    failed,
    stop,
    toggle: (what: Reading) => (reading === what ? stop() : start(what)),
  };
}
