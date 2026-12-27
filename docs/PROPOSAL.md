# PlainRx proposal

PlainRx helps a patient understand their hospital discharge papers. They paste or photograph the papers. PlainRx rewrites them as short steps, lists medicines and visits, and helps set reminders. It explains what the papers say. It never gives medical advice of its own.

## Tech stack

| Part | Choice | Why |
|---|---|---|
| App | Next.js (App Router), React, TypeScript | One codebase for the screens and the small server that keeps the API key secret. Works on any phone browser, with nothing to install. |
| Reading, rewriting, translating | Claude API, Opus 5.5 by default | Reads photos and text, and returns data in a fixed shape. This model does not require 30-day data retention; the newer Opus 5.6 does. |
| Safety checks | Plain TypeScript, no AI | The same input always gives the same result, and the checks can be tested. |
| Storage | None on the server. Optional browser storage. | Data we never store cannot leak from us. |
| Reminders | Calendar file (`.ics`) with alerts | Works when the app is closed, needs no account, and we never learn the schedule. |
| Tests | Vitest | Fast enough to run on every change. |

Left out on purpose: a database, accounts, analytics, and text-message reminders. Each one would make us store health data.

## How a plan is made

1. **Read.** A photo becomes text. Words that cannot be read become `[unclear]`, never a guess.
2. **Check.** The patient compares the text with the papers and fixes it. Pasted text goes through the same screen, with labeled names, birth dates and ID numbers taken out.
3. **Rewrite.** The model returns steps, medicines, visits and warning signs. Every item carries an exact quote from the papers.
4. **Verify.** Code compares each item with the papers and flags what does not match.
5. **Show.** Flagged items get a yellow "We are not sure" box, and a reminder only after the patient says they checked.
6. **Translate (optional).** The server rejects any sentence that lost a number or a medicine name, and the app shows the English instead.

### What gets flagged

- The quote is not in the papers, or the name, dose or directions are not in the quote.
- A plain sentence has a number the papers do not support.
- The times per day do not match our own reading of the directions ("TID", "every 8 hours").
- A dose, schedule, or full date is missing.
- A visit's weekday and date disagree.
- A dose is printed in the papers but no item uses it. This catches some left-out medicines.
- The model says it is unsure, or the photo had unreadable words.

### What the checks cannot catch

- A mistake in the original papers, such as the wrong drug.
- A plain sentence with the right numbers but the wrong meaning ("before food" turned into "after food").
- A medicine left out when its line has no dose.
- A photo-reading error the patient does not notice.
- A translation that keeps the numbers but changes the meaning.

This is why the exact quote sits next to every item, and why the clinical review below must happen before launch.

## Screens

| Screen | What it does |
|---|---|
| Homepage | Says what PlainRx is, with a sample to tap through. |
| 1. Start | Consent box, then add photos or paste text. In the demo, only the sample papers. Link to a saved plan. |
| 2. Check the words | Shows the exact text that will be used, ready to edit. |
| 3. Your plan | Warning signs first, then medicines, steps, visits, and questions to ask. Has the language menu, printed quotes, tick boxes, print, and save. |
| 4. Set reminders (part of the plan) | The patient picks every time. Shows why a medicine cannot have a reminder. |
| 5. Privacy | What is sent, what is kept, and a delete button. |

The "does not replace your care team" message is in the page footer, the consent box, and the top of every plan.

## MVP plan: 4 weeks

| Week | Work | Done when |
|---|---|---|
| 1 | This scaffold, plus live testing with an API key on 30 made-up discharge papers (6 are in `evals/`) | Every medicine and dose is either right or flagged |
| 2 | Photo testing: creases, shadows, handwriting, tables. Tune the prompts. | No wrong digit goes unflagged in the photo set |
| 3 | Fixed, human-checked wording for buttons and warnings in the first 2 languages. Bilingual clinicians rate translations. Test with a screen reader. | Reviewers approve both languages |
| 4 | A pharmacist and a nurse review plans. Try it with 5 to 8 patients or caregivers. Finish the launch checklist in [PRIVACY.md](PRIVACY.md). | No open safety issue |

Start the vendor agreements and legal review in week 1. They can take longer than the code.

### In the scaffold now

Paste, photo reading, text check, plain steps, medicine and visit lists, flags, 12 languages, tick boxes, calendar reminders, optional saving, printing.

### Known gaps

- **Not yet run against the live AI service.** Reading level, photo accuracy and translation quality are unmeasured.
- The start and check screens and the page footer are in English only. The plan and its reminder settings are translated by machine.
- Reading level is estimated but does not block a hard-to-read plan.
- PDFs are not accepted. Take a photo or paste the text.
- Numeric dates are read month first, as US papers print them.

### Later

PDF upload, read-aloud, sharing with a caregiver, a hospital version, and reminders inside the app. The last three mean storing health data and need a new privacy review.
