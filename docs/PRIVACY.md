# Privacy and patient data

This is an engineering plan, not legal advice. Have a health privacy lawyer review it before anyone uses real papers.

## Status: test version only

Without any settings the site runs in demo mode. It has no place to enter papers, the server accepts only the built-in sample, and the AI service is never called, even if a key is present. Turning on the live service takes `PLAINRX_LIVE_AI=1`.

The "Do not use real patient papers" banner always shows in demo mode. With the live service on, it stays until `NEXT_PUBLIC_DEMO_MODE=false` is set at build time. Leave it on until the launch checklist is done.

## Where the data goes

| Data | Path | Kept by PlainRx |
|---|---|---|
| Photo | Browser → our server → AI provider | No. Held in memory for the request. |
| Text of the papers | Browser → our server → AI provider | No. Held in memory for the request. |
| Plan sentences, for translation | Browser → our server → AI provider | No. Held in memory for the request. |
| Plan and tick marks | Stay in the browser | Only if the patient turns on saving. Not encrypted. |
| Calendar file | Browser → the patient's own calendar | No |

## Built in

- **Less data sent.** Labeled names, birth dates, record numbers and Social Security numbers are taken out of pasted text in the browser. This is best effort, and the patient reviews the result. It does not make the text anonymous.
- **Photos are redrawn before upload,** which drops location and other hidden data. Names in the picture are still sent, so the app asks patients to cover them.
- **Clean logs.** Errors log the route, error type, status and provider request ID. A test checks that patient text stays out.
- **No caching.** API replies are marked `no-store`.
- **Locked-down pages.** The security policy lets the page connect only to our own server. There are no analytics or outside scripts.
- **Limits.** Requests from other sites are blocked, sizes are capped, and each address gets 30 requests per 10 minutes.
- **Reading aloud stays on the device.** Only voices the browser marks as local are used. Others send the text to a company's server. The built-in English sample plan plays recordings from this site instead. They were made ahead of time from made-up papers.
- **Quiet reminders.** Calendar entries leave out medicine and clinic names unless the patient turns them on.
- **Papers are treated as data.** The prompts say to ignore instructions inside them, the model has no tools, and the checks run on whatever comes back.

## AI provider settings

Checked against Anthropic's [data retention page](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention) in December 2026:

- Health data covered by HIPAA needs a signed business associate agreement (BAA) **and** an organization with HIPAA readiness turned on.
- The features used here (messages, structured outputs) are listed as eligible. Beta features generally are not covered, so this app uses none. That includes automatic fallback to another model.
- Schemas are cached apart from messages without the same protection. Ours are fixed and must never contain patient details.
- Opus 5.6 and the Fable and Mythos 5 models require 30-day retention. The default, Opus 5.5, does not. An account without a special arrangement still follows the provider's standard retention policy.

## Which rules may apply

- **HIPAA** applies if PlainRx is offered for a hospital, clinic or insurer. A direct-to-patient app may fall outside it.
- **FTC Health Breach Notification Rule** can cover [health apps outside HIPAA](https://www.federalregister.gov/documents/2024/05/30/2024-10855/health-breach-notification-rule). Sharing health data without permission can count as a breach.
- **Translation.** Covered health providers must have a qualified human translator review machine translation of [critical text](https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-A/part-92/subpart-C/section-92.201). A hospital version would need that step.
- **State laws** on consumer health data may apply.
- **FDA.** Ask counsel whether any feature makes this a medical device. Staying with "explain the papers, never advise" matters here.

## Launch checklist

- [ ] Lawyer has reviewed the rules above, the consent wording and the privacy page
- [ ] BAA signed with the AI provider and HIPAA readiness on
- [ ] BAA signed with the hosting company, and request-body logging confirmed off everywhere
- [ ] Rate limiting at the network edge. The built-in limit is per server process, and it trusts `x-forwarded-for`, so the host must set that header itself
- [ ] API key kept in the host's secret store, with a spending cap
- [ ] Pharmacist, nurse and bilingual reviewers have signed off on test results
- [ ] Outside security test done
- [ ] Written plan for a breach and for reports of a wrong plan, with a contact address in the app
- [ ] Only then: `PLAINRX_LIVE_AI=1` and `NEXT_PUBLIC_DEMO_MODE=false`

## Rules for contributors

Never put real papers, photos or plans in the repository, tests, issues or chat. Use made-up examples like `lib/sample.ts`.
