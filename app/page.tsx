import Link from "next/link";
import { SampleExplorer, type SampleLine } from "@/components/home/SampleExplorer";
import { StoryPlayer } from "@/components/story/StoryPlayer";
import { FLAG_LABELS } from "@/lib/labels";
import { LANGUAGES } from "@/lib/languages";
import { SAMPLE_DRAFT, SAMPLE_TEXT } from "@/lib/sample";
import { verifyPlan } from "@/lib/verify";

/** The same checked plan the app shows, so the homepage cannot drift from the product. */
/** One line of the sample papers, followed through "How it works". */
const example = SAMPLE_DRAFT.medicines[0]!;

function sampleLines(): SampleLine[] {
  const plan = verifyPlan(SAMPLE_TEXT, SAMPLE_DRAFT);
  const why = (item: { flags: (keyof typeof FLAG_LABELS)[]; unsureReason: string | null }) =>
    item.flags.length ? (item.unsureReason ?? FLAG_LABELS[item.flags[0]!]) : null;
  return [
    ...plan.medicines.map((m) => ({ id: m.id, quote: m.quote, kind: m.action === "stop" ? "Stop" : "Medicine", plain: m.plain, unsure: why(m) })),
    ...plan.steps.map((s) => ({ id: s.id, quote: s.quote, kind: "What to do", plain: s.text, unsure: why(s) })),
    ...plan.appointments.map((a) => ({ id: a.id, quote: a.quote, kind: "Visit", plain: a.plain, unsure: why(a) })),
    ...plan.warningSigns.map((w) => ({ id: w.id, quote: w.quote, kind: "Get help if", plain: w.text, unsure: why(w) })),
  ];
}

export default function Home() {
  return (
    <main className="home">
      <section className="hero">
        <div className="hero-copy">
          <h1>
            <span className="they-say">They wrote “PO&nbsp;TID.”</span>{" "}
            <span className="we-say">
              It means <mark>by&nbsp;mouth,</mark> <mark>3&nbsp;times a day.</mark>
            </span>
          </h1>
          <p className="lead">
            PlainRx turns hospital discharge papers into steps you can follow, a medicine list you can check off, and
            reminders for your phone.
          </p>
          <div className="row">
            <Link href="/app" className="button">
              Try it with sample papers
            </Link>
            <Link href="#story" className="button secondary">
              Watch Jo’s story
            </Link>
          </div>
        </div>
      </section>

      <section id="story" className="wrap story-section">
        <h2>Meet Jo</h2>
        <p className="intro">Jo just got home from the hospital with papers that are hard to read.</p>
        <StoryPlayer />
      </section>

      <section id="try" className="band try">
        <div className="wrap">
          <h2>Tap a line. See what it means.</h2>
          <p className="intro">These are made-up discharge papers. Every marked line has a plain version.</p>
          <SampleExplorer text={SAMPLE_TEXT} lines={sampleLines()} />
        </div>
      </section>

      <section id="how" className="wrap how">
        <h2>How it works</h2>
        <ol>
          <li>
            <div>
              <h3>Add your papers</h3>
              <p>Take a photo of each page, or paste the text from your patient portal.</p>
            </div>
            <p className="slip photo">{example.quote}</p>
          </li>
          <li>
            <div>
              <h3>Check the words</h3>
              <p>See exactly what PlainRx read. Fix anything wrong before it goes further.</p>
            </div>
            <p className="slip">
              START amoxicillin <mark>500 mg</mark> capsule, <mark>1 capsule</mark> PO <mark>TID</mark> for{" "}
              <mark>7 days</mark>
            </p>
          </li>
          <li>
            <div>
              <h3>Follow your plan</h3>
              <p>Get short steps, your medicines, your visits, and when to call for help. Then set reminders.</p>
            </div>
            <div className="card">
              <h4>{example.name}</h4>
              <p>{example.plain}</p>
              <p aria-hidden="true">
                Taken today: 1<span className="box on" />2<span className="box" />3<span className="box" />
              </p>
            </div>
          </li>
        </ol>
        <p className="hint">On this test site, step 1 uses the sample papers.</p>
      </section>

      <section className="band unsure-band">
        <div className="wrap split">
          <div>
            <h2>When it isn’t sure, it says so</h2>
            <p>
              The sample papers list a prednisone taper but never say how much to take. PlainRx does not guess. It marks
              the gap and gives you a question to ask.
            </p>
            <p>
              Each dose, number, and date is compared with the words on your papers. Anything that does not match gets
              the same yellow box. The exact words from your papers stay one tap away.
            </p>
          </div>
          <div className="item unclear">
            <p className="tag">Ask first</p>
            <h3>Prednisone</h3>
            <p className="main">Your papers list prednisone but do not say how much to take. Ask before you take it.</p>
            <div className="unsure">
              <strong>We are not sure about this. Check with your care team.</strong>
              <p>The papers do not say how much prednisone to take or when.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap languages">
        <h2>In the language you think in</h2>
        <p className="intro">
          The English stays next to every translation, so you and your nurse can look at the same line.
        </p>
        <ul>
          {LANGUAGES.map((l) => (
            <li key={l.code} lang={l.code}>
              {l.name}
            </li>
          ))}
        </ul>
        <p className="hint">Translations are made by a computer. The demo has Spanish.</p>
      </section>

      <section className="band private">
        <div className="wrap split">
          <div>
            <h2>Your papers are yours</h2>
            <p>
              PlainRx has no accounts, ads, or trackers, and its server does not store your papers. A plan is saved only
              if you ask, and only on your own device.
            </p>
            <p>
              <Link href="/privacy">Read how your information is handled</Link>
            </p>
          </div>
          <div>
            <h2>It does not replace your care team</h2>
            <p>
              PlainRx explains what your papers say. It does not give medical advice, and it can make mistakes. If
              something looks wrong or you are not sure, call your doctor, nurse, or pharmacist.
            </p>
          </div>
        </div>
      </section>

      <section className="wrap last">
        <h2>See the whole plan</h2>
        <p className="intro">Walk through the sample from start to finish. No sign-up.</p>
        <Link href="/app" className="button">
          Try it with sample papers
        </Link>
      </section>
    </main>
  );
}
