"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Plan, Translation } from "@/lib/schema";
import { pickVoice, speechFor, type Reading } from "@/lib/speech";

const NONE: readonly SpeechSynthesisVoice[] = [];
let voices = NONE;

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

  const voice = pickVoice(available, translation?.language ?? "en");

  function silence() {
    queue.current = [];
    window.speechSynthesis?.cancel();
  }

  function stop() {
    silence();
    setReading(null);
    setItemId(null);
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
      part.onstart = () => queue.current === run && setItemId(id);
      part.onerror = () => {
        if (queue.current !== run) return;
        stop();
        setFailed(true);
      };
      return part;
    });
    run.at(-1)!.onend = () => queue.current === run && stop();
    queue.current = run;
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

  return {
    canRead: voice !== null,
    reading,
    itemId,
    failed,
    stop,
    toggle: (what: Reading) => (reading === what ? stop() : start(what)),
  };
}
