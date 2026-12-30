"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Plan, Translation } from "@/lib/schema";
import { joinParts, pickVoice, recordingUrl, speechFor, type Reading, type Speech } from "@/lib/speech";

const NONE: readonly SpeechSynthesisVoice[] = [];
let voices = NONE;

/** Some phones accept speech and then never start it. */
const START_LIMIT_MS = 5_000;
const DOWNLOAD_LIMIT_MS = 15_000;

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

/** `sample` is true for the built-in sample plan, which has recordings in English. */
export function useReadAloud(plan: Plan, translation: Translation | null, sample: boolean) {
  const available = useSyncExternalStore(watchVoices, () => voices, () => NONE);
  const [reading, setReading] = useState<Reading | null>(null);
  const [itemId, setItemId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  // The browser can drop speech that nothing points to. It also tells late events from an earlier run apart.
  const queue = useRef<readonly unknown[]>([]);
  const audio = useRef<HTMLAudioElement | null>(null);
  const startTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const voice = pickVoice(available, translation?.language ?? "en");
  const recorded = sample && !translation;

  function silence() {
    queue.current = [];
    clearTimeout(startTimer.current);
    audio.current?.pause();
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

  function playRecordings(parts: Speech[]) {
    // One player for the whole run: phones only let a player that was started by a tap keep going.
    const player = (audio.current ??= new Audio());
    const failThis = () => queue.current === parts && fail();
    const play = (i: number) => {
      const part = parts[i];
      if (queue.current !== parts) return;
      if (!part) return stop();
      clearTimeout(startTimer.current);
      startTimer.current = setTimeout(failThis, DOWNLOAD_LIMIT_MS);
      player.onplaying = () => {
        if (queue.current !== parts) return;
        clearTimeout(startTimer.current);
        setItemId(part.id);
      };
      player.onended = () => play(i + 1);
      player.onerror = failThis;
      player.src = recordingUrl(part.text);
      player.play().catch(failThis);
    };
    queue.current = parts;
    play(0);
  }

  function start(what: Reading) {
    silence();
    setFailed(false);
    setReading(what);
    setItemId(null);
    const parts = joinParts(speechFor(plan, translation, what));
    if (recorded) return playRecordings(parts);
    const run = parts.map(({ id, text, lang }) => {
      const part = new SpeechSynthesisUtterance(text);
      // Never leave the choice to the browser: its default may be a voice that sends the words away.
      part.voice = pickVoice(available, lang) ?? voice;
      part.lang = part.voice?.lang ?? lang;
      part.rate = 0.95;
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
      if (recorded) {
        if (audio.current?.paused && !audio.current.ended) audio.current.play().catch(() => {});
        return;
      }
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
  }, [active, recorded]);

  return {
    canRead: recorded || voice !== null,
    reading,
    itemId,
    failed,
    stop,
    toggle: (what: Reading) => (reading === what ? stop() : start(what)),
  };
}
