"use client";

import { useEffect, useRef, useState } from "react";
import { Story } from "./Story";
import { DURATION, POSTER } from "./timeline";

const clock = (seconds: number) => `0:${String(Math.floor(seconds)).padStart(2, "0")}`;

export function StoryPlayer() {
  const [time, setTime] = useState(POSTER);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [sound, setSound] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const position = started ? time : 0; // Before the start, the picture is a still from later on.
  const ended = time >= DURATION;

  // Start once when scrolled into view, unless the visitor prefers less motion.
  useEffect(() => {
    if (started || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        setStarted(true);
        setTime(0);
        setPlaying(true);
      },
      { threshold: 0.6 },
    );
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, [started]);

  useEffect(() => {
    if (!playing) return;
    let last: number | undefined;
    let frame = requestAnimationFrame(function step(now) {
      // Cap the step so the story does not jump after the tab was hidden.
      const passed = last === undefined ? 0 : Math.min(0.1, (now - last) / 1000);
      last = now;
      // While the sound plays, the picture follows it, so they cannot drift apart.
      const heard = audio.current && !audio.current.paused && audio.current.currentTime;
      setTime((t) => Math.min(DURATION, heard || t + passed));
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  if (playing && ended) setPlaying(false);

  function playSound(from: number) {
    audio.current!.currentTime = from;
    // If the browser blocks or cannot load it, the story goes on without sound.
    audio.current!.play().catch(() => {});
  }

  function play(withSound: boolean) {
    const from = started && !ended ? time : 0;
    setTime(from);
    setStarted(true);
    setPlaying(true);
    if (withSound) playSound(from);
  }

  function pause() {
    setPlaying(false);
    audio.current!.pause();
  }

  const toggle = () => (playing ? pause() : play(sound));

  function toggleSound() {
    setSound(!sound);
    if (sound) audio.current!.pause();
    else play(true);
  }

  return (
    <div className="story">
      <div ref={stage} className="story-stage" onClick={toggle}>
        <Story time={time} />
      </div>
      <p className="sr-only">
        A short cartoon. With the sound on, a narrator reads the captions. Jo has a cough and goes to the hospital. A nurse gives Jo papers to take home. Jo cannot follow
        words like “PO TID,” “dyspnea,” and “taper.” Jo opens PlainRx. It says to take 1 capsule by mouth 3 times a day
        for 7 days. It also says it is not sure about the prednisone, because the papers do not say how much to take, and
        tells Jo to ask first. Now Jo knows what to do and what to ask.
      </p>
      <audio ref={audio} src="/jo-story.mp3" preload="none" />
      <div className="story-controls">
        <button type="button" className="button secondary" onClick={toggle}>
          {playing ? "Pause" : ended ? "Play again" : "Play"}
        </button>
        <button type="button" className="button secondary" onClick={toggleSound}>
          {sound ? "Turn sound off" : "Turn sound on"}
        </button>
        <input
          type="range"
          aria-label="Position in the story"
          aria-valuetext={`${clock(position)} of ${clock(DURATION)}`}
          min={0}
          max={DURATION}
          step={0.01}
          value={position}
          onChange={(e) => {
            setStarted(true);
            pause();
            setTime(Number(e.target.value));
          }}
        />
        <span aria-hidden="true">
          {clock(position)} / {clock(DURATION)}
        </span>
      </div>
    </div>
  );
}
