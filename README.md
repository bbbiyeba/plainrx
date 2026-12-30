# PlainRx

**Hospital papers, in plain words.**

PlainRx turns hospital discharge papers into steps you can follow, a medicine and visit checklist, and reminders for your phone.

### [Try it at plainrx.vercel.app →](https://plainrx.vercel.app)

No sign-up. The live site is a demo that uses made-up sample papers.

**Status: ongoing project.** PlainRx is still being built and tested, so expect changes. Ideas and bug reports are welcome in [Issues](https://github.com/bbbiyeba/plainrx/issues).

> **PlainRx does not replace your care team.** It is a reading helper. It does not give medical advice, and it can make mistakes. If something looks wrong or you are not sure, call your doctor, nurse, or pharmacist. In an emergency, call 911.

## Meet Jo

[![Cartoon of Jo at a kitchen table, puzzled by hospital papers. The words "PO TID?", "Taper?" and "Dyspnea?" float around, and Jo asks, "What do I do?"](docs/jo.jpg)](https://plainrx.vercel.app/#story)

Jo comes home from the hospital with papers that say things like "PO TID" and "taper." PlainRx turns one line into "Take 1 capsule by mouth 3 times a day for 7 days." For another, it says it is not sure and tells Jo to ask first.

[Watch Jo's story](https://plainrx.vercel.app/#story) (30 seconds, with captions and an optional voiceover), or [walk through the sample papers yourself](https://plainrx.vercel.app/app).

## What it does

- **Plain steps.** Rewrites medical words and short forms, aiming for a 6th-grade reading level.
- **One checklist.** Puts medicines, doses, visits, and when to call for help in one place you can check off or print.
- **Says when it is not sure.** Compares each dose, number, and date with the words on the papers. Anything that does not match is flagged, so you know to ask.
- **Shows the original.** The exact words from the papers stay one tap away.
- **Reads aloud.** Speaks the whole plan or one part, warnings included, and marks each item as it goes. The English sample plan uses recordings. Everything else uses only voices on your device.
- **Reminders.** Makes a calendar file for daily medicines and visits. Medicine names stay out of it unless you turn them on.
- **Private by design.** No accounts, ads, or trackers. The server does not store papers, and a plan is saved only if you ask, on your own device.

### In the demo and in the full version

| | Live demo | Full version |
|---|---|---|
| Papers | Made-up sample | Photos or pasted text |
| Translation | Spanish | All 12 languages |
| Checklist, flags, and reminders | Yes | Yes |
| AI service | Never called | Reads, rewrites, and translates |

The full version is in this repository. It is still in testing and is not switched on for the public site. It stays off until the [launch checklist](docs/PRIVACY.md#launch-checklist) for real health information is done. **Do not use real patient papers.**

## Languages

Reads English papers and translates the plan into:

Spanish (Español) · Simplified Chinese (简体中文) · Traditional Chinese (繁體中文) · Vietnamese (Tiếng Việt) · Tagalog · Korean (한국어) · Arabic (العربية) · French (Français) · Haitian Creole (Kreyòl Ayisyen) · Russian (Русский) · Portuguese (Português) · Amharic (አማርኛ)

The English stays next to every translation, so a patient and a nurse can look at the same line. Translations are made by a computer and can be wrong.

## For developers

Built with Next.js, React, and TypeScript.

### Run it

Needs Node 22 or 24.

```sh
npm install
npm run dev        # http://localhost:3000
```

This starts the same demo as the live site. It needs no API key.

To try the full version on your own computer, copy `.env.example` to `.env.local`, then set `ANTHROPIC_API_KEY` and `PLAINRX_LIVE_AI=1`. Use made-up papers only, and do not set `PLAINRX_LIVE_AI` on a public site before the launch checklist is done.

### Check it

```sh
npm run check      # lint, types, tests
npm run build
npm run eval       # live test on made-up papers; needs an API key and costs money
```

`npm run eval` checks that each medicine in `evals/cases.ts` is either right or flagged, that stopped medicines are marked, and that the reading level is near 6th grade. It also reads a made-up photo and checks that numbers and medicine names survive in all 12 languages.

### Live AI test

You can run the same test on GitHub, without installing anything. It uses made-up papers only and costs money each time.

1. In the repo, open **Settings > Secrets and variables > Actions** and add a secret named `ANTHROPIC_API_KEY`. Use a key with a low spending limit.
2. Open **Actions > Live AI test** and press **Run workflow**.

This does not turn on AI for the website.

### Where things are

| Path | What it is |
|---|---|
| `lib/verify.ts` | Compares the AI's draft with the papers and flags mismatches |
| `lib/numbers.ts` | Reads numbers and "times a day" without AI |
| `lib/translate.ts` | Checks translations for lost numbers and names |
| `lib/speech.ts` | Decides what is read aloud and picks a voice on the device |
| `lib/reminders.ts` | Decides what can have a reminder and builds the calendar file |
| `lib/redact.ts` | Takes labeled identifiers out of text before it is sent |
| `lib/server/` | AI calls, prompts, and request limits |
| `components/`, `app/` | Screens and API routes |

### Change the look

| To change | Edit |
|---|---|
| Colors, widths, corners | The `:root` values at the top of `app/globals.css` |
| Fonts | `app/layout.tsx` |
| Homepage words and sections | `app/page.tsx` |
| The Jo cartoon: captions and timing | `components/story/timeline.ts` |
| The Jo cartoon: drawing | `components/story/Story.tsx` and `Person.tsx` |
| The tap-a-line sample | `components/home/SampleExplorer.tsx` |
| Header and footer | `app/layout.tsx` |

### Read more

- [Proposal: stack, MVP plan, screens, safety checks](docs/PROPOSAL.md)
- [Privacy and patient data, with the launch checklist](docs/PRIVACY.md)

## License

[MIT](LICENSE). Built by [Bryce Biyeba](https://github.com/bbbiyeba).
