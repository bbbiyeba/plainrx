import type { Metadata } from "next";
import { DeleteSaved } from "@/components/DeleteSaved";
import { isDemo } from "@/lib/server/mode";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <main className="narrow stack prose">
      <h1>Your privacy</h1>
      {isDemo() && (
        <div className="notice">
          <p>
            <strong>This site is a demo.</strong> It works only with made-up papers. There is no place to add your own,
            and nothing is sent to an AI service. The rest of this page describes the full version.
          </p>
        </div>
      )}
      <h2>What leaves your phone or computer</h2>
      <ul>
        <li>The text you agree to send, and any photos you choose.</li>
        <li>Your plan, if you ask for another language.</li>
      </ul>
      <p>
        They go to our server, which passes them to Anthropic, the company whose AI reads and rewrites them. We only use
        them to make your plan.
      </p>
      <h2>What we keep</h2>
      <ul>
        <li>Our server does not save your papers, photos, or plan.</li>
        <li>Our error logs do not hold any words from your papers.</li>
        <li>There are no accounts, ads, or tracking tools.</li>
      </ul>
      <h2>What stays on your device</h2>
      <p>
        Your plan is saved only if you turn on “Save on this device.” Anyone who can open this browser can read it.
        Do not turn it on if you share the device. PlainRx ignores a saved plan after 90 days and deletes it the next
        time you open the app.
      </p>
      <DeleteSaved />
      <h2>Reading aloud</h2>
      <p>
        PlainRx uses only voices that your browser says are on your device. It skips voices that send the words to
        another company. If your device has no voice for a language, reading aloud is turned off. The sample plan
        in English plays recordings from this site instead.
      </p>
      <h2>Your calendar</h2>
      <p>
        Reminders are a file you add to your own calendar. They leave out medicine and clinic names unless you choose to
        show them. Deleting your plan here does not delete reminders from your calendar.
      </p>
      <h2>Before you send</h2>
      <p>
        We try to remove your name, birth date, and record numbers from text before it is sent. This does not catch
        everything, so please check. We cannot remove them from photos. Cover them first.
      </p>
    </main>
  );
}
