import type { Metadata } from "next";
import Link from "next/link";
import { showTestBanner } from "@/lib/server/mode";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <main className="narrow stack prose">
      <h1>Terms of use</h1>
      <p>Last updated December 30, 2026. By using PlainRx, you agree to these terms.</p>
      <h2>What PlainRx is</h2>
      <p>
        PlainRx is a reading helper. It explains hospital discharge papers in plain words. It is a personal project by
        Bryce Biyeba, not a hospital, clinic, or pharmacy.
      </p>
      <h2>It is not medical advice</h2>
      <p>
        PlainRx can make mistakes or leave things out. Always follow your papers and your care team. Do not start, stop,
        or change a medicine because of something you read here. If you are not sure, call your doctor, nurse, or
        pharmacist.
      </p>
      <p>
        <strong>
          If you think this is an emergency, <a href="tel:911">call 911</a>.
        </strong>
      </p>
      {showTestBanner() && (
        <>
          <h2>This is a test version</h2>
          <p>Use it only with the made-up sample papers. Do not use it with real patient papers.</p>
        </>
      )}
      <h2>Translations</h2>
      <p>A computer makes the translations, and they can be wrong. Ask your care team for an interpreter.</p>
      <h2>Fair use</h2>
      <p>Do not try to break the site, overload it, or use it to harm anyone.</p>
      <h2>No promises</h2>
      <p>
        PlainRx is free and comes as it is. We do not promise that it will always work or always be right. As far as the
        law allows, we are not responsible for harm that comes from using it.
      </p>
      <h2>The code</h2>
      <p>
        The code is open for anyone to use under the <Link href="/license">MIT License</Link>.
      </p>
      <h2>Your information</h2>
      <p>
        The <Link href="/privacy">privacy page</Link> says what happens to your information.
      </p>
      <h2>Changes and questions</h2>
      <p>
        These terms may change, and the date at the top will change with them. To ask a question, open an issue on{" "}
        <a href="https://github.com/bbbiyeba/plainrx/issues">GitHub</a>. Anyone can read issues, so never put health
        information in one.
      </p>
    </main>
  );
}
