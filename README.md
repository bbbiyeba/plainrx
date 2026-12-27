# PlainRx

Turns hospital discharge papers into plain steps, a medicine and visit checklist, and calendar reminders, in the patient's own language.

> **Test version. Do not use real patient papers.** PlainRx is a reading helper. It does not replace a doctor, nurse or pharmacist, and it can make mistakes.

- [Proposal: stack, MVP plan, screens, safety checks](docs/PROPOSAL.md)
- [Privacy and patient data, with the launch checklist](docs/PRIVACY.md)

## Run it

Needs Node 22 or 24.

```sh
npm install
npm run dev        # http://localhost:3000
```

This starts **demo mode**: the homepage and the app, using only the made-up sample papers and fixed Spanish. There is no place to enter real papers, and the AI service is never called.

For the live service, copy `.env.example` to `.env.local`, then set `ANTHROPIC_API_KEY` and `PLAINRX_LIVE_AI=1`. Use made-up papers only until the launch checklist in [docs/PRIVACY.md](docs/PRIVACY.md) is done.

## Deploy on Vercel

1. On GitHub, make `main` the default branch (Settings → General → Default branch). Vercel publishes that branch.
2. At [vercel.com/new](https://vercel.com/new), sign in with GitHub and import the `plainrx` repository. If it is not listed, choose the option to adjust GitHub permissions and give Vercel access to it.
3. Leave every setting as it is. **Add no environment variables.** Choose Deploy.

After that, each push to `main` updates the site, and each pull request gets its own preview link. Do not set `PLAINRX_LIVE_AI` on a public site before the launch checklist is done.

## Change the look

| To change | Edit |
|---|---|
| Colors, widths, corners | The `:root` values at the top of `app/globals.css` |
| Fonts | `app/layout.tsx` |
| Homepage words and sections | `app/page.tsx` |
| The Jo cartoon: captions and timing | `components/story/timeline.ts` |
| The Jo cartoon: drawing | `components/story/Story.tsx` and `Person.tsx` |
| The tap-a-line sample | `components/home/SampleExplorer.tsx` |
| Header and footer | `app/layout.tsx` |

## Check it

```sh
npm run check      # lint, types, tests
npm run build
npm run eval       # live test on made-up papers; needs an API key and costs money
```

`npm run eval` checks that each medicine in `evals/cases.ts` is either right or flagged, that stopped medicines are marked, and that the reading level is near 6th grade.

## Where things are

| Path | What it is |
|---|---|
| `lib/verify.ts` | Compares the AI's draft with the papers and flags mismatches |
| `lib/numbers.ts` | Reads numbers and "times a day" without AI |
| `lib/translate.ts` | Checks translations for lost numbers and names |
| `lib/reminders.ts` | Decides what can have a reminder and builds the calendar file |
| `lib/redact.ts` | Takes labeled identifiers out of text before it is sent |
| `lib/server/` | AI calls, prompts, and request limits |
| `components/`, `app/` | Screens and API routes |

## License

[MIT](LICENSE). Built by [Bryce Biyeba](https://github.com/bbbiyeba).
