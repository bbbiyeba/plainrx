/*
 * Makes the music and sound effects for the Jo cartoon. Everything is computed here, with no samples.
 * If scene lengths change in components/story/timeline.ts, change the times below too. Then:
 *   node scripts/story-sound.mjs story.wav && ffmpeg -i story.wav -b:a 112k public/jo-story.mp3
 */
import { writeFileSync } from "node:fs";

const RATE = 44100;
const LENGTH = 29;
const music = new Float64Array(RATE * LENGTH);
const effects = new Float64Array(RATE * LENGTH);

let seed = 7;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const TAU = 2 * Math.PI;

/** Adds a sound to a track. `wave` gets seconds since the start. */
function add(track, at, length, gain, wave) {
  const start = Math.round(at * RATE);
  const count = Math.round(length * RATE);
  for (let i = 0; i < count && start + i < track.length; i++) {
    const t = i / RATE;
    const edges = Math.min(1, t / 0.004, (length - t) / 0.02);
    track[start + i] += gain * edges * wave(t);
  }
}

const NOTES = { C: 0, "C#": 1, D: 2, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, B: 11 };
const hz = (note) => 440 * 2 ** ((NOTES[note.slice(0, -1)] + 12 * (Number(note.at(-1)) + 1) - 69) / 12);

/** Marimba-like note. */
function pluck(at, note, gain = 0.2, ring = 0.32, track = music) {
  const f = hz(note);
  add(track, at, ring * 5, gain, (t) =>
    Math.sin(TAU * f * t) * Math.exp(-t / ring) + 0.22 * Math.sin(TAU * f * 3.93 * t) * Math.exp(-t / (ring * 0.2)));
}
function bass(at, note, length = 0.8, gain = 0.2) {
  const f = hz(note);
  add(music, at, length, gain, (t) => (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * 2 * f * t)) * Math.exp(-t * 1.8));
}
function pad(at, notes, length, gain = 0.028) {
  for (const f of notes.map(hz)) {
    add(music, at, length, gain, (t) =>
      Math.min(1, t / 0.35, (length - t) / 0.35) * (Math.sin(TAU * f * t) + Math.sin(TAU * f * 1.003 * t) + 0.3 * Math.sin(TAU * 2 * f * t)));
  }
}

/** Noise through a resonant filter whose center moves from `from` to `to`. */
function hiss(at, length, gain, from, to, shape, width = 0.6) {
  let low = 0;
  let band = 0;
  add(effects, at, length, gain, (t) => {
    const p = t / length;
    const k = 2 * Math.sin((Math.PI * (from + (to - from) * p)) / RATE);
    low += k * band;
    band += k * (noise() - low - width * band);
    return band * shape(p);
  });
}
const swell = (p) => Math.sin(Math.PI * p) ** 2;
const burst = (p) => Math.exp(-6 * p);

const whoosh = (at) => hiss(at - 0.3, 0.6, 0.2, 500, 2600, swell);
const paper = (at) => [0, 0.09, 0.2, 0.31].forEach((d, i) => hiss(at + d, 0.12, 0.18 - i * 0.02, 3200, 5200, swell, 0.9));
const step = (at) => {
  add(effects, at, 0.12, 0.27, (t) => Math.sin(TAU * (95 - 250 * t) * t) * Math.exp(-t * 38));
  hiss(at, 0.05, 0.06, 1500, 900, burst);
};
const bubble = (at, gain = 0.16) => add(effects, at, 0.11, gain, (t) => Math.sin(TAU * (420 * t + 2600 * t * t)) * Math.exp(-t * 22));
function cough(at) {
  for (const [d, gain] of [[0, 1.1], [0.27, 0.9]]) {
    hiss(at + d, 0.2, gain, 1000, 600, burst, 0.45);
    add(effects, at + d, 0.17, gain * 0.35, (t) => Math.sign(Math.sin(TAU * (190 - 300 * t) * t)) * Math.exp(-t * 20) * 0.5);
  }
}
/** Cartoon mumbling, so mouths that move make a sound without words. */
function mumble(from, to, pitch) {
  for (let at = from, i = 0; at < to; at += 0.125, i++) {
    if (i % 5 === 4) continue;
    const f = pitch * [1, 1.18, 0.94, 1.1, 1, 1.26, 1.05][i % 7];
    const vowel = [700, 480, 900, 560][i % 4];
    add(effects, at, 0.1, 0.13, (t) => {
      let sum = 0;
      for (let h = 1; h <= 9; h++) sum += Math.sin(TAU * f * h * t) * (0.12 + Math.exp(-(((f * h - vowel) / 260) ** 2)));
      return sum * Math.sin((Math.PI * t) / 0.1);
    });
  }
}

// ---- Music: 120 beats a minute, so a bar is 2 seconds and the app opens on a downbeat at 16 s.
const bar = (at, root, chord, pattern, gain) => {
  bass(at, root);
  bass(at + 1, root, 0.7, 0.14);
  pattern.forEach((n, i) => n !== null && pluck(at + i * 0.25, chord[n], gain));
};
const stroll = [0, null, 1, null, 2, null, 1, null];
bar(0, "A2", ["A4", "C5", "E5"], stroll, 0.15);
bar(2, "F2", ["A4", "C5", "F5"], stroll, 0.15);
bar(4, "C3", ["G4", "C5", "E5"], stroll, 0.15);
bar(6, "G2", ["G4", "B4", "D5"], stroll, 0.15);
bar(8, "C3", ["G4", "C5", "E5"], [0, null, 1, null, 2, null, null, null], 0.14);

// Puzzled: sparse, with a wrong-sounding lean.
[["D3", "D4", "F4", "G#4"], ["D3", "D4", "F4", "B4"]].forEach(([low, a, b, c], i) => {
  const at = 10 + i * 2;
  bass(at, low, 0.6, 0.16);
  pluck(at, a, 0.14, 0.16);
  pluck(at + 0.75, b, 0.14, 0.16);
  pluck(at + 1.25, c, 0.15, 0.2);
});
bass(14, "E2", 1.2, 0.18);
pluck(14, "G#4", 0.13, 0.25);
pluck(14.5, "B4", 0.13, 0.25);
pluck(15, "D5", 0.14, 0.4);

// The app opens: bright and busy.
const bright = [0, 1, 2, 1, 3, 2, 1, 2];
bar(16, "C3", ["C5", "E5", "G5", "C6"], bright, 0.14);
pad(16, ["C4", "E4", "G4"], 2.1);
bar(18, "F2", ["C5", "F5", "A5", "C6"], bright, 0.13);
pad(18, ["C4", "F4", "A4"], 2.1);
bar(20, "G2", ["B4", "D5", "G5", "B5"], [0, 1, 2, 1, 3, null, null, null], 0.13);
pad(20, ["B3", "D4", "G4"], 1.2);
// Not sure: quieter, but calm.
bar(21.5, "A2", ["A4", "C5", "E5"], [0, null, 1, null, 2, null, 1, null], 0.11);
pad(21.5, ["A3", "C4", "E4"], 2.5);
bar(24, "F2", ["C5", "F5", "A5", "C6"], [0, 1, 2, 3, null, null, null, null], 0.14);
bar(25, "G2", ["D5", "G5", "B5", "D6"], [0, 1, 2, 3, 2, 3], 0.14);
pad(24, ["A3", "C4", "F4"], 1.2);
pad(25, ["B3", "D4", "G4"], 1.6);
// Ending
bass(26.5, "C3", 2.2, 0.22);
["C5", "E5", "G5", "C6"].forEach((n, i) => pluck(26.5 + i * 0.09, n, 0.17, 0.6));
pad(26.5, ["C4", "E4", "G4", "C5"], 2.4, 0.032);

// ---- Effects, at the times things happen on screen
for (let n = 0; ; n++) {
  const at = (Math.PI / 2 + n * Math.PI) / 7.5;
  if (at > 4.5) break;
  step(at);
}
cough(1.02);
cough(2.72);
hiss(3, 0.9, 0.17, 900, 400, swell); // doors
for (const at of [5, 9.5, 15, 17.5, 21, 24, 26.6]) whoosh(at);
bubble(5.5);
mumble(5.6, 7.3, 285);
paper(6.9);
bubble(8.1);
mumble(8.2, 8.85, 215);
for (const at of [10.1, 10.9, 11.7]) bubble(at, 0.19);
bubble(12.7);
mumble(12.8, 13.85, 205);
paper(15.15);
for (const [i, n] of ["G5", "C6", "E6"].entries()) pluck(16 + i * 0.08, n, 0.2, 0.55, effects); // the app opens
hiss(17.8, 0.65, 0.24, 2200, 3400, swell, 0.9); // highlighter
bubble(18.5);
for (const [i, n] of ["E6", "G6", "C7"].entries()) pluck(19.4 + i * 0.3, n, 0.15, 0.16, effects); // check marks
hiss(21.3, 0.65, 0.22, 2200, 3400, swell, 0.9);
pluck(22, "E5", 0.17, 0.3, effects); // "Ask before you take it"
pluck(22.18, "A5", 0.17, 0.4, effects);
bubble(24.4);
mumble(24.5, 25.65, 235);

// ---- Mix, soften the peaks, and write a WAV file
const out = new Float64Array(music.length);
let peak = 0;
for (let i = 0; i < out.length; i++) {
  const fade = Math.min(1, (LENGTH - i / RATE) / 0.6);
  out[i] = Math.tanh((music[i] * 0.72 + effects[i]) * 1.5) * fade;
  peak = Math.max(peak, Math.abs(out[i]));
}
const file = Buffer.alloc(44 + out.length * 2);
file.write("RIFF", 0);
file.writeUInt32LE(36 + out.length * 2, 4);
file.write("WAVEfmt ", 8);
file.writeUInt32LE(16, 16);
file.writeUInt16LE(1, 20);
file.writeUInt16LE(1, 22);
file.writeUInt32LE(RATE, 24);
file.writeUInt32LE(RATE * 2, 28);
file.writeUInt16LE(2, 32);
file.writeUInt16LE(16, 34);
file.write("data", 36);
file.writeUInt32LE(out.length * 2, 40);
out.forEach((v, i) => file.writeInt16LE(Math.round((v / peak) * 0.8 * 32767), 44 + i * 2));
writeFileSync(process.argv[2] ?? "story.wav", file);
