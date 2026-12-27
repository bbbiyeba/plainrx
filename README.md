# PlainRx

Turns hospital discharge papers into plain steps, a medicine and visit checklist, and calendar reminders, in the patient's own language.

> **Test version. Do not use real patient papers.** PlainRx is a reading helper. It does not replace a doctor, nurse or pharmacist, and it can make mistakes.

- [Proposal: stack, MVP plan, screens, safety checks](docs/PROPOSAL.md)
- [Privacy and patient data, with the launch checklist](docs/PRIVACY.md)

## Run it

Needs Node 22 or newer.

```sh
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3000
```

In `.env.local`, do one of these:

- Set `ANTHROPIC_API_KEY` to use the live AI service.
- Set `PLAINRX_FAKE_AI=1` to click through with canned results. Only the built-in sample works, any photo returns the sample text, and translations are English with a language tag.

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
