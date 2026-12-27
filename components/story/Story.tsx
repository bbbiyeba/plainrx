import type { ReactNode } from "react";
import { JO, NURSE, Person } from "./Person";
import { ease, mix, pop, r, sceneAt, type SceneId } from "./timeline";

/*
 * The whole story as one drawing for a given time. It holds no state, so any
 * moment can be drawn on its own. Phones crop the sides: keep what matters
 * between x = 110 and x = 1170.
 */

const INK = "#14233a";
const MARKER = "#dcf763";
const FLOOR = 612;

function Words({ x, y, lines, size = 38, mono, bold, fill = INK, middle, end }: {
  x: number; y: number; lines: string[]; size?: number; mono?: boolean; bold?: boolean; fill?: string; middle?: boolean; end?: boolean;
}) {
  return (
    <text x={x} y={y} fontSize={size} fill={fill} fontWeight={bold ? 700 : 400} textAnchor={middle ? "middle" : end ? "end" : "start"} fontFamily={mono ? "var(--mono)" : "var(--sans)"}>
      {lines.map((line, i) => (
        <tspan key={i} x={x} dy={i ? size * 1.22 : 0}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

/** Speech bubble. (x, y) is the tip of the tail. */
function Bubble({ x, y, w, lines, p, mono, lean = 0 }: { x: number; y: number; w: number; lines: string[]; p: number; mono?: boolean; lean?: number }) {
  if (p <= 0) return null;
  const h = 36 + lines.length * 48;
  return (
    <g transform={`translate(${x} ${y}) scale(${r(p)})`}>
      <path d={`M0 0L${lean - 18} -34h40z`} fill="#fff" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <rect x={lean - w / 2} y={-30 - h} width={w} height={h} rx="24" fill="#fff" stroke={INK} strokeWidth="5" />
      <path d={`M${lean - 13} -34h30`} stroke="#fff" strokeWidth="9" />
      <Words x={lean} y={-h + 23} lines={lines} middle bold={!mono} mono={mono} />
    </g>
  );
}

function Paper({ size = 1 }: { size?: number }) {
  return (
    <g transform={`scale(${size})`}>
      <rect x="-42" y="-56" width="84" height="108" fill="#fff" stroke={INK} strokeWidth="5" />
      <path d="M-26 -36h34M-26 -16h52M-26 2h46M-26 20h52M-26 38h28" stroke="#8a99aa" strokeWidth="6" />
    </g>
  );
}

function Phone({ lit }: { lit: number }) {
  return (
    <>
      {lit > 0 && <circle r={r(100 * lit)} fill={MARKER} opacity="0.55" />}
      <rect x="-32" y="-58" width="64" height="112" rx="12" fill={INK} />
      <rect x="-24" y="-46" width="48" height="88" rx="4" fill={lit > 0 ? MARKER : "#7d8da0"} />
      <path d="M-14 -26h28M-14 -8h28M-14 10h18" stroke={INK} strokeWidth="6" opacity={r(lit)} />
    </>
  );
}

function Street({ t }: { t: number }) {
  const x = mix(150, 850, ease(t, -0.8, 4.9));
  const cough = (at: number) => t > at && t < at + 0.75;
  const coughing = cough(1) || cough(2.7);
  return (
    <>
      <rect width="1280" height="720" fill="#cfe3f5" />
      <circle cx="250" cy="130" r="46" fill="#fff1c9" />
      {[[400, 120], [80, 210]].map(([cx, cy]) => (
        <path key={cx} d={`M${r(cx! + t * 7)} ${cy}h120`} stroke="#fff" strokeWidth="44" strokeLinecap="round" />
      ))}
      <rect x="650" y="110" width="560" height="510" fill="#fff" />
      <rect x="650" y="110" width="560" height="26" fill="#0b4fa0" />
      {[0, 1, 2, 3, 4].flatMap((c) => [0, 1].map((row) => <rect key={`${c}${row}`} x={690 + c * 104} y={230 + row * 96} width="62" height="62" fill={(c + row) % 3 ? "#cfe3f5" : "#fff1c9"} />))}
      <rect x="780" y="26" width="300" height="84" rx="8" fill="#0b4fa0" />
      <Words x={930} y={83} lines={["HOSPITAL"]} size={46} bold fill="#fff" middle />
      <rect x="822" y="424" width="216" height="196" fill="#7d8da0" />
      <rect x={r(822 - 84 * ease(t, 3, 4))} y="424" width="106" height="196" fill="#dbeaf6" stroke="#fff" strokeWidth="7" />
      <rect x={r(932 + 84 * ease(t, 3, 4))} y="424" width="106" height="196" fill="#dbeaf6" stroke="#fff" strokeWidth="7" />
      <path d="M0 620h1280v100H0z" fill="#a9b8c7" />
      <path d="M560 620v-90" stroke="#6b4a35" strokeWidth="20" />
      <circle cx="560" cy="480" r="66" fill="#4f9a6a" />
      <Person look={JO} x={x} y={FLOOR + 14} t={t} mood="sick" stride={t * 7.5} talking={coughing} tilt={coughing ? 11 : 3} rightArm={12} />
      {[1, 2.7].map((at) => (
        <Bubble key={at} x={x + 78} y={FLOOR - 350} w={186} lean={70} lines={["Cough!"]} p={cough(at) ? pop(t, at, 0.25) : 0} />
      ))}
    </>
  );
}

function Desk({ t }: { t: number }) {
  const give = ease(t, 1.7, 2.7);
  return (
    <>
      <rect width="1280" height="720" fill="#dcebe8" />
      <rect x="130" y="120" width="190" height="150" fill="#fff" />
      <path d="M225 155v80M185 195h80" stroke="#3d9b8f" strokeWidth="24" />
      <circle cx="1090" cy="170" r="54" fill="#fff" stroke={INK} strokeWidth="6" />
      <path d={`M1090 170v-32M1090 170l${r(24 * Math.cos(t))} ${r(24 * Math.sin(t))}`} stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M0 620h1280v100H0z" fill="#b8cfcb" />
      <Person look={NURSE} x={880} y={FLOOR - 4} t={t + 1} mood="happy" talking={t > 0.5 && t < 2.4} badge leftArm={mix(20, 78, ease(t, 0.8, 1.6)) * (1 - ease(t, 2.8, 3.4)) + 6} />
      <path d="M700 470h480v150H700z" fill="#fff" />
      <path d="M680 455h520v28H680z" fill="#3d9b8f" />
      <Person look={JO} x={440} y={FLOOR + 14} t={t} mood={t > 2.7 ? "happy" : "fine"} rightArm={mix(8, 80, ease(t, 1, 1.8))} talking={t > 3.2 && t < 3.9} />
      <g transform={`translate(${r(mix(730, 612, give))} ${r(mix(392, 384, give) - Math.sin(give * Math.PI) * 30)}) rotate(${r(mix(8, -6, give))})`}>
        <Paper size={1.15} />
      </g>
      <Bubble x={850} y={208} w={450} lean={-30} lines={["Here are your papers.", "Feel better!"]} p={t < 2.9 ? pop(t, 0.5) : 0} />
      <Bubble x={440} y={212} w={250} lean={30} lines={["Thank you!"]} p={pop(t, 3.1)} />
    </>
  );
}

function Kitchen({ children }: { children: ReactNode }) {
  return (
    <>
      <rect width="1280" height="720" fill="#fbe9c6" />
      <rect x="140" y="80" width="200" height="190" fill="#cfe3f5" stroke="#fff" strokeWidth="14" />
      <path d="M240 80v190M140 175h200" stroke="#fff" strokeWidth="10" />
      <path d="M930 260h250" stroke="#a87846" strokeWidth="16" />
      <rect x="960" y="196" width="46" height="56" rx="6" fill="#d6503f" />
      <rect x="1030" y="176" width="40" height="76" rx="6" fill="#4f9a6a" />
      <path d="M1118 252v-30M1118 222q-26 -30 -6 -46M1118 222q28 -24 16 -52" stroke="#4f9a6a" strokeWidth="11" fill="none" strokeLinecap="round" />
      {children}
      <path d="M160 560h960v160H160z" fill="#a87846" />
      <path d="M130 535h1020v32H130z" fill="#c4925c" />
      <path d="M936 482h64v53h-64zM1000 494q28 2 0 28" fill="#fff" stroke="#fff" strokeWidth="6" />
    </>
  );
}

function Puzzled({ t }: { t: number }) {
  const words: [string, number, number, number, number][] = [
    ["PO TID?", 330, 390, 220, 0.6],
    ["Dyspnea?", 985, 370, 240, 1.4],
    ["Taper?", 400, 210, 200, 2.2],
  ];
  return (
    <Kitchen>
      <Person look={JO} x={640} y={700} t={t} mood="puzzled" tilt={Math.sin(t * 1.7) * 9} leftArm={14} rightArm={mix(20, 14, ease(t, 0, 1))} talking={t > 3.3 && t < 4.4} />
      <g transform={`translate(640 ${r(528 + Math.sin(t * 3) * 3)}) rotate(${r(Math.sin(t * 1.3) * 4)})`}>
        <Paper size={1.25} />
        <circle cx="-56" cy="14" r="17" fill={JO.skin} />
        <circle cx="56" cy="14" r="17" fill={JO.skin} />
      </g>
      {words.map(([word, x, y, w, at]) => {
        const p = pop(t, at);
        return (
          p > 0 && (
            <g key={word} transform={`translate(${x} ${r(y + Math.sin(t * 2 + at) * 9)}) rotate(${r(Math.sin(t * 1.6 + at * 3) * 5)}) scale(${r(p)})`}>
              <rect x={-w / 2} y="-38" width={w} height="68" fill="#fff" stroke={INK} strokeWidth="5" />
              <Words x={0} y={10} lines={[word]} mono middle />
            </g>
          )
        );
      })}
      <Bubble x={708} y={292} w={340} lean={120} lines={["What do I do?"]} p={pop(t, 3.2)} />
    </Kitchen>
  );
}

function Open({ t }: { t: number }) {
  const lift = ease(t, 0.2, 0.9);
  return (
    <Kitchen>
      <Person look={JO} x={640} y={700} t={t} mood={t > 1.1 ? "happy" : "fine"} tilt={mix(0, 6, lift)} leftArm={14} rightArm={mix(14, 122, lift)} inRight={<Phone lit={pop(t, 1)} />} />
      <g transform="translate(470 522) rotate(-8)">
        <Paper />
      </g>
      <g opacity={r(ease(t, 1.1, 1.5))}>
        <Logo x={1030} y={400} size={72} />
      </g>
    </Kitchen>
  );
}

/** (x, y) is the baseline between "Plain" and "Rx". */
function Logo({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 100})`}>
      <rect x="3" y="-84" width="134" height="112" fill={MARKER} />
      <Words x={-3} y={0} lines={["Plain"]} size={100} bold end />
      <Words x={12} y={0} lines={["Rx"]} size={100} bold />
    </g>
  );
}

function AppView({ t, unsure }: { t: number; unsure: boolean }) {
  const mark = ease(t, 0.3, 1);
  const card = pop(t, 1);
  const ticks = [1.9, 2.2, 2.5].map((at) => !unsure && t > at);
  return (
    <>
      <rect width="1280" height="720" fill="#ecf2f7" />
      <g transform="rotate(-2 340 330)">
        <rect x="118" y="64" width="452" height="620" fill="#fff" stroke="#c5d0db" strokeWidth="4" />
        <Words x={146} y={126} lines={["MEDICATIONS"]} size={34} mono fill="#4a5a6c" />
        <rect x="138" y={unsure ? 366 : 160} width={r(412 * mark)} height={unsure ? 98 : 144} fill={MARKER} />
        <Words x={146} y={198} lines={["amoxicillin 500 mg", "1 capsule PO TID", "for 7 days"]} size={36} mono />
        <Words x={146} y={404} lines={["Prednisone taper:", "take as directed"]} size={36} mono />
        <path d="M146 510h360M146 550h300" stroke="#c5d0db" strokeWidth="12" />
      </g>
      <rect x="622" y="34" width="546" height="760" rx="52" fill={INK} />
      <rect x="642" y="56" width="506" height="720" rx="34" fill="#fff" />
      <Logo x={760} y={126} size={42} />
      {card > 0 && (
        <g transform={`translate(895 340) scale(${r(card)}) translate(-895 -340)`}>
          <rect x="664" y="158" width="462" height="430" rx="16" fill={unsure ? "#fff1c9" : "#fff"} stroke={unsure ? "#b87a00" : "#c5d0db"} strokeWidth="5" />
          <Words x={692} y={216} lines={[unsure ? "Prednisone" : "amoxicillin"]} size={44} bold />
          {unsure ? (
            <>
              <Words x={692} y={280} lines={["We are not sure.", "Your papers do not", "say how much to take."]} size={40} />
              <Words x={692} y={456} lines={["Ask before you", "take it."]} size={44} bold fill="#7a4f00" />
            </>
          ) : (
            <>
              <Words x={692} y={280} lines={["Take 1 capsule", "by mouth 3 times", "a day for 7 days."]} size={44} />
              {ticks.map((on, i) => (
                <g key={i} transform={`translate(${692 + i * 128} 450)`}>
                  <rect width="84" height="84" rx="12" fill={on ? "#0b4fa0" : "#fff"} stroke="#0b4fa0" strokeWidth="6" />
                  {on && <path d="M20 44l16 17l30 -36" stroke="#fff" strokeWidth="11" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
                </g>
              ))}
            </>
          )}
        </g>
      )}
    </>
  );
}

function Happy({ t }: { t: number }) {
  return (
    <Kitchen>
      <Person look={JO} x={500} y={700 - Math.abs(Math.sin(t * 5)) * 14 * (1 - ease(t, 0.8, 1.4))} t={t} mood="happy" talking={t > 0.5 && t < 1.7} leftArm={mix(14, 138, ease(t, 0, 0.4))} rightArm={118} inRight={<Phone lit={1} />} />
      <Bubble x={578} y={268} w={460} lean={200} lines={["3 times a day. Got it!", "I’ll ask about the other."]} p={pop(t, 0.4)} />
    </Kitchen>
  );
}

function End({ t }: { t: number }) {
  const p = pop(t, 0.1, 0.5);
  return (
    <>
      <rect width="1280" height="720" fill="#fff" />
      <g transform={`translate(640 300) scale(${r(p)})`}>
        <Logo x={70} y={0} size={155} />
      </g>
      <g opacity={r(ease(t, 0.5, 0.9))}>
        <Words x={640} y={450} lines={["Hospital papers, in plain words"]} size={52} middle />
      </g>
    </>
  );
}

const DRAW: Record<SceneId, (t: number) => ReactNode> = {
  street: (t) => <Street t={t} />,
  desk: (t) => <Desk t={t} />,
  puzzled: (t) => <Puzzled t={t} />,
  open: (t) => <Open t={t} />,
  steps: (t) => <AppView t={t} unsure={false} />,
  unsure: (t) => <AppView t={t} unsure />,
  happy: (t) => <Happy t={t} />,
  end: (t) => <End t={t} />,
};

export function Story({ time }: { time: number }) {
  const { id, caption, local, length, first } = sceneAt(time);
  // A highlighter stroke wipes from one scene to the next.
  const wipeIn = first ? 1 : ease(local, 0, 0.3);
  const wipeOut = id === "end" ? 0 : ease(local, length - 0.3, length);
  return (
    <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {DRAW[id](local)}
      {wipeOut > 0 && <rect width={r(1280 * wipeOut)} height="720" fill={MARKER} />}
      {wipeIn < 1 && <rect x={r(1280 * wipeIn)} width={r(1280 * (1 - wipeIn))} height="720" fill={MARKER} />}
      <rect y="630" width="1280" height="90" fill={INK} />
      <Words x={640} y={689} lines={[caption]} size={40} middle fill="#fff" />
    </svg>
  );
}
