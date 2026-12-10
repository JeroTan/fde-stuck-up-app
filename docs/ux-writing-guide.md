# UX Writing Guide

How we write every word people see in Stuck Candidates: labels, buttons, messages, errors, emails and empty states.

## Voice

Write like a helpful person at a service desk talking to one customer: say what happened, then what to do next.

- **"We"** is Stuck Candidates. **"You"** is the person using it. Never write "the user".
- Name teams the way customers know them ("our support team"), not by internal role names.
- Keep one calm, plain tone everywhere. No hype, no jokes in errors, no guilt.

## Core rules

| Rule | Do | Don't |
|---|---|---|
| Active voice, simple tense | We sent you a new code. | A new code has been sent. |
| Talk to the person directly | Save your changes before you continue. | The user should save the changes. |
| Keep it short | Remove this photo? | Are you sure you want to remove this photo? It can't be undone. |
| Plain words, no jargon | This file type isn't supported. | Invalid MIME type. |
| Be specific about the fix | Enter your company name. | Required field. |
| Say what people can do | You can upload JPG, PNG or PDF files. | Don't upload other file types. |
| Take responsibility for errors | We couldn't load your account. Try again. | Error! Request failed. |
| Acknowledge finished tasks plainly | You've created your account. | Success! Account created!! |
| Never guilt-trip | Cancel. You can come back anytime. | Cancel and miss out on this offer. |
| One word per concept | Remove (everywhere) | Remove here, Delete there |
| Use digits | 5 files, 7 days | five files, seven days |

## Headings

- A heading names the page or the state: **Sign in**, **Your account**, **In progress**.
- No slogans, wordplay or teaser lines ("One check before you go.").
- No eyebrow + tagline + subtitle stacks. One plain title is enough.
- Sentence case. No ALL CAPS in copy.

## Buttons and links

- A button says what happens: **Submit application**, **Send reset link**, **Remove access**.
- Never "Learn more", "Get started", "Click here" or a bare arrow.
- A link must make sense out of context, for screen readers too.
- Refer to controls by their label ("Select **Continue**"), never by position ("the button on the right").
- Dialog buttons repeat the action in the question:
  - "Discard changes?" → **Discard** · **Keep editing**
  - Never **Yes** · **No**

## Errors

Every error has two parts: what went wrong, in plain words, then one next step.

| Situation | Message |
|---|---|
| Load failed | We couldn't load your account. Try again. |
| Missing field | Enter your email address, like name@example.com. |
| Wrong file | This file type isn't supported. Choose a JPG, PNG or PDF. |
| Offline | You're offline. Reconnect to continue. Nothing has been sent. |
| Too many tries | Too many tries. Wait a moment and try again. |
| Conflict | This changed while you were editing. Review it and try again. |

- No alarm words in customer copy: error, failed, invalid, fatal, denied.
- No technical codes, stack details or blame ("You entered it wrong").
- At most one "please" in a message, and only when it isn't padding.
- Show the message next to the field it is about, plus a summary at the top of long forms.

## Pending, unknown and empty states

- Say what has and hasn't happened: "No car is reserved and nothing has been charged."
- Never promise a time the system doesn't control ("This takes 2 minutes").
- If the result is unknown, say so and offer a way to check: "We couldn't confirm your payment. Check status."
- An empty state says what will appear and how to add the first item: "No invitations yet. Invite an employee to get started."

## Mechanics

- Sentence case for headings, labels and buttons.
- Contractions are fine: can't, we're, you'll.
- No em dashes. Use a period, comma, colon or parentheses.
- No exclamation marks.
- No "&" in labels. Write "and".
- Digits for numbers. Units next to the number: 10 MB, 7 days.
- Dates and times in one shared format, with the time zone where it matters.

## Translations

- Every customer-facing string exists in every supported language.
- Translate the meaning, not the word order.
- Keep the same tone and the same level of politeness in each language.
- Names, addresses and other entered data are never translated.
- Let text wrap. Never fix heights or bake text into images.

## Accessibility

- Every field has a visible label; placeholder text is never the only label.
- Icon-only buttons have an accessible name.
- Never rely on color alone. Every status has text.
- Write link and button text that works when read out of context.

## Before you ship: copy checklist

- [ ] Reads like a person wrote it. Read it out loud.
- [ ] Active voice, "we" and "you", no "the user".
- [ ] Every error says what went wrong and one next step.
- [ ] Buttons say what happens. Dialogs repeat the action.
- [ ] No jargon, codes, slogans, hype words or em dashes.
- [ ] One word per concept across all screens.
- [ ] Numbers are digits. Units are clear.
- [ ] Every language says the same thing.
- [ ] No promises the system can't keep.

## References

- Abayomi Ahmed-Tosin, "UX Writing Hacks To Craft Better Words In Your App" (Medium, 2021): https://medium.com/@tosin.abayomi/ux-writing-hacks-to-craft-better-words-in-your-app-d2e8d96ece14
- "What is UX Writing?" (Infragistics): https://www.infragistics.com/blogs/what-is-ux-writing
- "Improving UX Writing" (UXmatters, April 2020): https://www.uxmatters.com/mt/archives/2020/04/improving-ux-writing.php