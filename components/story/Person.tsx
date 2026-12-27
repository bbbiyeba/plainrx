import type { ReactNode } from "react";
import { r } from "./timeline";

export type Mood = "sick" | "fine" | "puzzled" | "happy";

interface Look {
  skin: string;
  shade: string;
  hair: string;
  top: string;
  sleeve: string;
  legs: string;
}

export const JO: Look = { skin: "#b9784f", shade: "#9c5f3a", hair: "#2a1b1c", top: "#0b4fa0", sleeve: "#083b79", legs: "#46566c" };
export const NURSE: Look = { skin: "#f0c7a0", shade: "#d9a578", hair: "#8a3b1e", top: "#3d9b8f", sleeve: "#2f7f75", legs: "#2f7f75" };

interface Props {
  look: Look;
  x: number;
  y: number;
  /** Story time, for blinking, breathing and talking. */
  t: number;
  mood?: Mood;
  talking?: boolean;
  /** Stride position while walking. */
  stride?: number;
  tilt?: number;
  /** Degrees each arm is raised: 0 hangs down, 90 points out. */
  leftArm?: number;
  rightArm?: number;
  inLeft?: ReactNode;
  inRight?: ReactNode;
  badge?: boolean;
}

/** Drawn with the feet at (0, 0), about 390 units tall. */
export function Person({ look, x, y, t, mood = "fine", talking, stride, tilt = 0, leftArm = 6, rightArm = 6, inLeft, inRight, badge }: Props) {
  const walking = stride !== undefined;
  const swing = walking ? Math.sin(stride) * 26 : 0;
  const bob = walking ? Math.abs(Math.cos(stride)) * -9 : Math.sin(t * 2.4) * 2;
  const blink = t % 2.9 < 0.13;

  const leg = (side: number, angle: number) => (
    <g transform={`translate(${side * 24} -128) rotate(${r(angle)})`}>
      <path d="M0 0V108" stroke={look.legs} strokeWidth="38" strokeLinecap="round" />
      <path d="M-8 118h24" stroke="#14233a" strokeWidth="22" strokeLinecap="round" />
    </g>
  );
  const arm = (side: number, angle: number, held: ReactNode) => (
    <g transform={`translate(${side * 56} -236) rotate(${r(-side * angle)})`}>
      <path d="M0 0V84" stroke={look.sleeve} strokeWidth="32" strokeLinecap="round" />
      {held && <g transform={`translate(0 106) rotate(${r(side * angle)})`}>{held}</g>}
      <circle cy="106" r="17" fill={look.skin} />
    </g>
  );

  return (
    <g transform={`translate(${r(x)} ${r(y)})`}>
      {leg(-1, swing)}
      {leg(1, -swing)}
      <g transform={`translate(0 ${r(bob)})`}>
        <rect x="-68" y="-268" width="136" height="164" rx="56" fill={look.top} />
        {badge && <rect x="18" y="-226" width="26" height="34" rx="4" fill="#fff" />}
        {!badge && <path d="M-26 -262q26 34 52 0" stroke={look.sleeve} strokeWidth="9" fill="none" strokeLinecap="round" />}
        {arm(-1, leftArm + (walking ? -swing : 0), inLeft)}
        {arm(1, rightArm + (walking ? -swing : 0), inRight)}
        <g transform={`translate(0 -262) rotate(${r(tilt)})`}>
          <Head look={look} mood={mood} blink={blink} mouth={talking ? 4 + Math.abs(Math.sin(t * 11)) * 13 : 0} bun={!!badge} />
        </g>
      </g>
    </g>
  );
}

function Head({ look, mood, blink, mouth, bun }: { look: Look; mood: Mood; blink: boolean; mouth: number; bun: boolean }) {
  const brow = { sick: 14, fine: 4, puzzled: 17, happy: 6 }[mood];
  const mouthShape = { sick: "M-15 -34q15 -11 30 0", fine: "M-15 -38q15 11 30 0", puzzled: "M-14 -32q8 -9 15 -3t14 -4", happy: "M-23 -44q23 32 46 0z" }[mood];
  return (
    <>
      {bun ? (
        <>
          <circle cy="-136" r="27" fill={look.hair} />
          <circle cy="-68" r="69" fill={look.hair} />
        </>
      ) : (
        // Jo's curls
        [[-52, -88, 32], [-42, -124, 33], [-6, -142, 35], [34, -130, 33], [56, -94, 31], [-60, -56, 24], [61, -58, 23]].map(([cx, cy, size]) => (
          <circle key={`${cx}`} cx={cx} cy={cy} r={size} fill={look.hair} />
        ))
      )}
      <circle cx="-60" cy="-60" r="13" fill={look.shade} />
      <circle cx="60" cy="-60" r="13" fill={look.shade} />
      <ellipse cy="-62" rx="59" ry="61" fill={look.skin} />
      <path d={bun ? "M-58 -76q18 -50 60 -46t56 46q-26 -30 -56 -28t-60 28z" : "M-54 -86q8 -40 54 -38t54 38q-20 -20 -40 -14t-34 -4t-34 18z"} fill={look.hair} />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 23} -66)`}>
          <ellipse rx="7" ry={blink ? 1.5 : 9} fill="#14233a" />
          <path d="M-12 -23q12 -7 24 0" transform={`rotate(${side * brow} 0 -23)`} stroke="#14233a" strokeWidth="6" strokeLinecap="round" />
          <circle cx={side * 14} cy="22" r="10" fill={mood === "sick" ? "#d6503f" : look.shade} opacity={mood === "sick" ? 0.7 : 0.35} />
        </g>
      ))}
      <path d="M-2 -56q8 8 -2 11" stroke={look.shade} strokeWidth="5" fill="none" strokeLinecap="round" />
      {mouth > 0 ? (
        <ellipse cy="-31" rx="13" ry={r(mouth)} fill="#5a1f1f" />
      ) : (
        <path d={mouthShape} stroke="#5a1f1f" strokeWidth={mood === "happy" ? 4 : 6} fill={mood === "happy" ? "#fff" : "none"} strokeLinecap="round" strokeLinejoin="round" />
      )}
    </>
  );
}
