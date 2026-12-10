# Stuck Candidates: spec

Status: ready for agent · Source: grilling rounds 1–4 (Dec 2026) · Terms follow GLOSSARY.md

## Problem Statement

Every Monday, the office manager exports applicants from the hiring platform into a spreadsheet. She then spends about two hours working out which candidates are stuck: who finished the assessment but nobody called, who was invited to interview but never booked, and who has been sitting in one status for more than a week. After that, she writes each hiring manager an email listing their stuck candidates.

The work is manual and slow, and it's easy to get wrong. The export is messy: dates come in mixed formats, some rows have no hiring manager, some have no status date, and some are duplicates. Hiring managers also keep asking her where things stand, which adds to the load.

## Solution

**Stuck Candidates** is a local web app. She uploads the export (.csv or .xlsx), and in seconds she gets:

- One list per **Hiring Manager**. Each entry is a stuck **Application** with its **Stuck reason**, **Days stuck**, **Days overdue** and a **Next action**, sorted most overdue first.
- Applications the app can't judge are listed under the **Action needed** flags instead of being dropped.
- A **Manager summary** email draft for each manager, fully written and ready to copy or download.
- A **Candidate email** draft for any single application, written for its **Stuck reason**.

What makes an application "stuck" is set in one editable **Stuck rules** table. Results are always calculated from the current rules, so the same file and the same settings always give the same result.

A later phase adds an MCP server inside the same app. Her own AI agent can then upload data, read results and compose emails through tools, and the app shows what the agent did.

The app runs on her own machine on Windows, macOS or Linux, from a cloned repo. There's no deployment, no Docker and no sign-in.

## Flows

Format: Flow → Node → `>` intent → L1 feature → L2 part → L3 element → L4 behavior → L5 data/backend. Visual tokens live in DESIGN.md, and page copy and layout live in EXPERIENCE.md.

```
# Flow 1: Weekly upload
Node 1: Opens the app
> Monday morning, right after exporting from the hiring platform.
L1: Upload page (home)
  L2: Upload area
    L3: Drop zone + "Choose file" button (.csv, .xlsx)
      L4: Rejects other file types with a plain message. One file at a time.
  L2: Upload history
    L3: List of past Uploads (file name, uploaded at, as-of date, stuck count) → open / remove
      L4: Newest first. Remove asks to confirm.
        L5: Reads Uploads from storage.
    L3: Each Upload → "How this file was read" → Node 4/L2 details dialog
Node 1.1: Smart Upload isn't installed yet
> The first time, and every time after, until she installs it or opts out.
L1: Smart Upload dialog (opens at the very start of the app)
  L2: Title "Smart Upload" · one line on what it does · download size
    L3: "Download" · "Not now" · checkbox "Don't show this again" (then only in Settings → Flow 5 / Node 5)
      L4: Download → progress bar in the dialog. Closing the dialog moves the progress to a notification at the bottom left.
        L4: The app stays fully usable meanwhile and matches with word lists, fuzzy spelling and cell clues only.
          L5: All-or-nothing install: downloads to a temporary folder, verifies every file, then moves it into the data folder in one step. A failed or stopped download leaves nothing behind and the notification offers Retry.
Node 2: Uploads the export
> She drops the file in.
L1: Processing dialog → closes into a processing notification (bottom right) that follows her across pages
  L2: Shows the step the server is on: reading → matching columns → reading status words (Smart Upload when it runs) → saving
    L3: "Keep working" or ✕ closes the dialog; the notification reopens it. Done → "Upload organized" notification (Node 4). Needs an answer → "Answer now" opens the question. Problem → plain error + "Try again".
      L4: Finishing within about 1 second skips the dialog so it never flashes.
        L5: The upload runs as a server-side job with an id; the app shell polls its stage, so the notification survives page changes. One job at a time.
L1: Upload processing
  L2: Read file → match columns → parse rows → match status words
    L3: Columns are matched in four ways, each only for what the earlier ways left unsure:
      L4: 1. Saved Column mapping and word lists (Aliases), ignoring case, spaces, "_", "-" and plurals
      L4: 2. Fuzzy spelling: 1 typo in words of 4–7 letters, 2 in longer words
      L4: 3. Cell clues: "@" → Email · mostly dates → Status date · numbers 0–100 → Assessment score · a few repeated status words → Status · a few repeated person names → Hiring manager · a mostly unique name → Candidate name. Clues confirm, break ties or fill gaps; they never override a clear header match.
      L4: 4. Smart Upload (when installed and on): every column, as header plus sample values, gets assigned a field. Applies at 70% confidence or more.
        L5: No field ranks above another. "Required" only decides whether Node 2.2 appears.
    L3: Columns that fit no field are kept as extra details on each Application.
    L3: Every decided answer is saved as an Alias: headers into the Column mapping, status words into that rule's "Also called" list. The same file matches exactly next time.
Node 2.1: Every required field is settled
> Every normal Monday, and most files from other systems.
  L3: No mapping step. Goes straight to Node 3.
Node 2.2: A required field is still unsure after all four ways
> No column looks like a name, or two columns are equally likely.
L1: Column mapping step, for the unsure fields only
  L2: One row per unsure field (Candidate name, Job title, Status)
    L3: Field → dropdown of file headers, with the other answers already applied.
      L4: "Save and continue" stores the answer in the Column mapping.
        L5: Writes the Column mapping to settings.
Node 3: Date format check
Node 3.1: The file shows its date format
> For example, 11/30/2026 can only be MM/DD.
  L3: No question asked.
Node 3.2: Slash dates with no clue either way
> Every slash date has both parts at 12 or less.
L1: Date question (one question per Upload)
  L2: "Is 11/12/2026 the 12th of November or the 11th of December?" → two choices
    L5: Stores the chosen format on the Upload.
Node 4: Upload summary
> She checks that nothing important was lost, then moves on.
L1: Summary panel
  L2: Rows read · Applications · Duplicates dropped · Action needed count · As-of date (editable)
    L3: "See results" → Flow 2 / Node 1
      L5: Upload + Applications + Candidates saved. Results are calculated on read.
  L2: "Upload organized" notification, bottom right
    L3: Fades after 10 seconds, stays while hovered. Click → details dialog.
      L4: Details dialog: columns matched by another name · status words read as which Status · a "Smart Upload" tag on model answers · how many other columns were kept · links to Settings.
        L5: The match report is stored on the Upload so the dialog can reopen from the Upload history.

# Flow 2: Review stuck results
Node 1: Results, Table view
> She wants each manager's to-do list.
L1: Results page
  L2: Header: Upload picker · As-of date · View tabs (Table | Cards) · Severity legend
  L2: Toolbar (shared by Table, Cards and Bubbles; carries over when switching views)
    L3: Search box → matches any part of candidate name, email, job title, hiring manager or Status (as written or as read), ignoring case
    L3: Filters → Hiring manager · Stuck reason · Status · Job title (each multi-select) · Days overdue from–to · "Need action only" toggle · "Show on time too" toggle
      L4: Active filters show as removable chips, plus "Clear all". The group header counts follow the filters ("4 of 12 stuck").
        L5: Filtering and search run in the browser on the results already loaded. Search, filters, sort and grouping live in the page address, so Back, refresh and links keep them. The agent link's ?manager= is the Hiring manager filter.
  L2: Table, grouped by Hiring Manager (A–Z, "No hiring manager" last)
    L3: Group header: manager name · stuck count · Action needed count · "Draft summary" → Flow 3
    L3: Click a row → Application details panel (Node 5)
    L3: Row: Candidate · Job title · Status · Days stuck · Days overdue (severity color + number) · Stuck reason · Next action · Assessment score · Note · "⋯" menu → Node 3
      L4: Default order: Action needed flags first, then Days overdue (high to low), then candidate name A–Z. Shows stuck Applications only unless "Show on time too" is on.
    L3: Sorting: click a column header to sort by it (again to reverse, a third time to return to the default order). Rows sort inside each manager group, and Action needed rows stay first.
      L4: "Group by manager" switch (on by default). Off → one list across all managers, sorted the same way, with a Hiring manager column added.
        L5: Stuck engine on read (current Stuck rules + Managers & jobs).
Node 2: Results, Cards view
> She wants to see which manager has the biggest pile-up.
L1: Cards grid (most stuck first)
  L2: Manager card: name · active Applications · stuck count · ring of initials (one dot per active Application, colored by severity)
    L3: Click card → side panel slides in from the right
      L4: Panel: horizontal bars (left to right, length = Days overdue), most overdue at the top, Action needed flags above the bars. Esc or ✕ closes it.
Node 3: Row / dot menu
> She acts on one candidate.
L1: "⋯" button (also opens on right-click)
  L2: Draft email to candidate → Flow 4 · Copy candidate details · Show in manager's list
Node 4: Changes the as-of date
> She reopens an old Upload or fixes the date.
  L3: The date control on the Upload saves and recalculates.
Node 5: Application details panel
> She wants the whole row, including what the app doesn't use.
L1: Right-side panel (Sheet), opened by clicking an Application in Table, Cards or Bubbles
  L2: Candidate · Email · Job title · Hiring manager · Status as written in the file + the Status it was read as · status date · Days stuck · Days overdue · Stuck reason · Next action · flags · note
  L2: "Other columns from the file": every column that fit no field, with its header and value
    L4: Esc or ✕ closes it. The same extra details appear in "Copy candidate details", in MCP reads and in the Manager summary, never in a Candidate email.

# Flow 3: Send manager summaries
Node 1: Opens a manager's draft
> Monday's real goal: tell each manager what to chase.
L1: Email draft dialog (Manager summary)
  L2: Subject (read-only preview) · Body (read-only preview)
    L3: Copy subject · Copy body · Download .eml · "Next manager" →
      L4: Copy confirms inline ("Copied"). The .eml has the subject and body filled in and no recipient.
        L5: Email composer using the Manager summary template. Each Application lists its other columns under its line.

# Flow 4: Candidate email
Node 1: Drafts an email to one candidate
> For example, a candidate who never booked their interview.
L1: Email draft dialog (Candidate email): same controls as Flow 3 / Node 1 / L2–L3
  L5: Uses the Candidate email template for this Application's Stuck reason.

# Flow 5: Configure settings
Node 1: Managers & jobs
> Fix "No hiring manager" once, not every Monday.
L1: Settings > Managers & jobs
  L2: One block per Hiring Manager → their jobs as chips → add/remove job · add manager
    L3: "Jobs with no hiring manager" list → "Add to…" a manager
      L4: Results update straight away for every Upload.
Node 2: Stuck rules
L1: Settings > Stuck rules
  L2: Table: Status · Stuck after (days) · Stuck reason · Next action. Plus a default row ("any other status") and a list of statuses that are never stuck.
    L3: Each rule and the never-stuck list have an "Also called" field: comma-separated Aliases.
      L4: A word can belong to one rule or the never-stuck list only. Saving a word claimed twice is refused with the clashing rule named.
    L3: Edit inline · Add rule · Reset to default
Node 3: Column mapping
L1: Settings > Column mapping → same form as Flow 1 / Node 2.2
Node 5: Smart Upload
L1: Settings > Smart Upload card
  L2: Not installed: one line on what it does · size · "Download" → same progress bar as Flow 1 / Node 1.1
  L2: Installed: On/Off switch · size on disk · "Uninstall"
    L4: Off → matching uses the first three ways only. Uninstall deletes the model files.
Node 4: Email templates
L1: Email templates page (sidebar)
  L2: Manager summary (1 template) · Candidate emails (1 per Stuck reason)
    L3: Subject + body editor with placeholder chips · Live preview using the latest Upload · Reset to default

# Flow 6: Bubbles view (v1.1)
Node 1: Spots the worst cases at a glance
L1: Results > Bubbles tab
  L2: One bubble per active Application, gathered to the center. Size and color follow severity. Manager filter at top right.
    L3: Hover/focus → tooltip. Click or "⋯" → Flow 2 / Node 3.
      L4: Respects reduced motion (static layout). Keyboard focus moves through bubbles in rank order.

# Flow 7: Connect an agent (MCP, phase 2)
Node 1: Connects her agent once
L1: MCP page (sidebar)
  L2: Detected agents → one "Connect" button each
    L3: Click → adds Stuck Candidates for all projects → "Connected" + restart step if the agent needs one
  L2: Advanced (collapsed)
    L3: Connect a project folder (paste a path → preview → merge) · Copy snippets · Claude Desktop bridge snippet
Node 2: Her agent works with the data
> "Collect this week's export and draft emails for Mike."
L1: MCP tools (Flow 1 through Flow 4 logic, no UI)
  L2: The app shows "Your agent added a new upload · View it" when data changes.
```

## User Stories

**Uploading**
1. As the office manager, I want to drop this week's export into the app, so that I don't have to sort through the spreadsheet by hand.
2. As the office manager, I want to upload an .xlsx file as well as a .csv, so that I don't have to convert the export first.
3. As the office manager, I want the app to recognize the export's columns automatically, so that a normal Monday takes zero setup.
4. As the office manager, I want to match columns myself only when a header is missing or renamed, so that a changed export doesn't block me.
5. As the office manager, I want my column choices remembered, so that I only map a changed export once.
6. As the office manager, I want the app to read dates in any common format, so that mixed date styles in one file don't break the results.
7. As the office manager, I want the app to ask me once when a file's date format is truly ambiguous, so that 11/12 is never silently read the wrong way.
8. As the office manager, I want exact duplicate rows dropped and counted, so that the same candidate isn't listed twice.
9. As the office manager, I want a re-application kept as its own application, so that a candidate who applied again isn't merged with their old application.
10. As the office manager, I want a summary after each upload (rows read, applications, duplicates dropped, rows that need action), so that I know nothing went missing.
11. As the office manager, I want the as-of date to default to today and be editable, so that day counts match the day I exported.
12. As the office manager, I want each upload kept with its own as-of date, so that reopening last week's upload shows last week's numbers.
13. As the office manager, I want to see and remove past uploads, so that I control what's stored on my machine.
14. As the office manager, I want a clear message when I pick a file that isn't .csv or .xlsx, so that I know what to do instead.
15. As the office manager, I want a clear message when a file has no usable rows, so that I'm not left looking at an empty page.

**Stuck detection**
16. As the office manager, I want candidates who finished the assessment more than 2 days ago and weren't called flagged as "Not called", so that strong candidates aren't left waiting.
17. As the office manager, I want candidates invited to interview more than 3 days ago who haven't booked flagged as "Not booked", so that I can resend the booking link.
18. As the office manager, I want offers unanswered after 5 days flagged as "Offer not answered", so that we follow up before we lose the candidate.
19. As the office manager, I want any other status that hasn't changed for more than 7 days flagged as "Idle", so that nothing quietly stalls.
20. As the office manager, I want the next action for an Idle application to depend on its status, so that managers know exactly what to do.
21. As the office manager, I want Rejected and Hired applications never flagged, so that the lists only show live work.
22. As the office manager, I want status names matched regardless of capitals, so that "New candidate" and "New Candidate" count as the same status.
23. As the office manager, I want statuses the rules don't name to fall under the default rule, so that a new status in the export is still checked.
24. As the office manager, I want each stuck application to show both days stuck and days overdue, so that I can tell how long it's waited and how late it is.
25. As the office manager, I want lists sorted by days overdue, so that the most urgent case comes first whatever rule it falls under.
26. As the office manager, I want applications with a missing, unreadable or future date flagged as "Action needed" at the top, so that bad data gets fixed instead of hidden.
27. As the office manager, I want an unreadable date shown exactly as written in the file, so that I can find it in the hiring platform.
28. As the office manager, I want an older stuck application marked "Also re-applied on <date>", so that the manager has context before chasing it.
29. As the office manager, I want the assessment score shown next to each candidate, so that managers can see it without it changing the ranking.

**Hiring managers**
30. As the office manager, I want each application listed under the hiring manager named on its row, so that the export stays the source of truth.
31. As the office manager, I want a job to be able to have more than one hiring manager, so that messy real-world exports still work.
32. As the office manager, I want rows with no hiring manager filled in from my Managers & jobs settings when the job has exactly one manager, so that I fix gaps once.
33. As the office manager, I want rows that can't be assigned grouped under "No hiring manager", so that they're still handled instead of lost.
34. As the office manager, I want to add a job under a manager in settings and see every upload update straight away, so that the fix applies to past uploads too.

**Viewing results**
35. As the office manager, I want a table grouped by hiring manager, so that I can see each person's to-do list.
36. As the office manager, I want manager cards with a ring of colored initials, so that I can see who has the biggest pile-up.
37. As the office manager, I want to click a card and see that manager's applications as bars in a side panel, so that I can scan severity without leaving the overview.
38. As the office manager, I want severity shown as a gradient from green through amber to red, so that urgency is readable at a glance.
39. As the office manager, I want severity also shown as numbers and labels, so that colors aren't the only signal.
40. As the office manager, I want a legend explaining the colors, so that I don't have to guess what they mean.
41. As the office manager, I want to switch between uploads from the results page, so that I can compare weeks.
42. As the office manager, I want a "⋯" menu on each row and a matching right-click menu, so that actions work with a mouse, a keyboard or touch.
43. As the office manager, I want to copy a candidate's details from the menu, so that I can paste them anywhere.
44. As the office manager, I want "Show in manager's list" from any view, so that I can jump to the full context.
45. As the office manager, I want a bubble view sized and colored by severity, filterable by manager, so that the worst cases stand out (v1.1).
46. As the office manager, I want every view usable by keyboard and screen reader, so that the tool works for everyone.

**Emails**
47. As the office manager, I want a ready-to-send summary email for each hiring manager, so that Monday's emails take minutes, not an hour.
48. As the office manager, I want each summary to list every stuck application with reason, days stuck and next action, so that the manager knows exactly what to do.
49. As the office manager, I want rows needing action included in the summary, so that managers help fix bad data too.
50. As the office manager, I want the "No hiring manager" summary addressed to me, so that I handle those myself.
51. As the office manager, I want to copy the subject and body separately, so that I can paste them into any mail app.
52. As the office manager, I want to download a summary as an .eml file, so that it opens as a draft in my mail app.
53. As the office manager, I want to move to the next manager's draft in one click, so that I can go through all of them quickly.
54. As the office manager, I want a candidate email drafted for that candidate's stuck reason, so that I can nudge them directly.
55. As the office manager, I want to edit every template, with placeholders and a live preview, so that emails sound like us.
56. As the office manager, I want to reset any template to its default, so that a bad edit is easy to undo.
57. As a hiring manager, I want my summary short and sorted by urgency, so that I can act on it in five minutes.

**Settings**
58. As the office manager, I want to edit the stuck rules (status, days, reason, next action), so that the definition of stuck can change with the business.
59. As the office manager, I want to add a rule for a new status, so that I can handle it without a developer.
60. As the office manager, I want to reset the rules to their defaults, so that I can recover from mistakes.
61. As the office manager, I want rule changes to update results straight away for every upload, so that what I see always matches the current rules.

**Running the app**
62. As a developer, I want to clone the repo and run one command to get a working app on Windows, macOS or Linux, so that setup isn't a project in itself.
63. As a developer, I want the database created and migrated automatically on start, so that there's nothing to set up by hand.
64. As a developer, I want the app on a fixed local address that stops with a clear message when the port is taken, so that agent configs never point at the wrong port.
65. As the office manager, I want my data kept only on my machine and out of version control, so that candidate details stay private.

**Agent (MCP, phase 2)**
66. As the office manager, I want to connect the app to my AI agent with one click, so that I don't have to edit config files.
67. As the office manager, I want the app to detect which agents I have installed, so that I only see options that apply to me.
68. As the office manager, I want an advanced option to connect a single project, see the change first and keep my existing config, so that nothing of mine gets overwritten.
69. As the office manager, I want my agent to upload an export by file path or pasted text, so that I can say "collect this week's export" in chat.
70. As the office manager, I want my agent asked the same date question the app would ask me, so that agent uploads are just as accurate.
71. As the office manager, I want my agent to get the stuck list sorted and filtered by manager, so that it can answer "who is Mike's worst case?"
72. As the office manager, I want my agent to compose the same emails the app composes, so that the wording stays consistent.
73. As the office manager, I want my agent to read (but not change) the rules and managers, so that it can explain why someone is stuck.
74. As the office manager, I want my agent to delete one upload or all uploads, so that I can clean up from chat.
75. As the office manager, I want the open app to tell me when my agent changed the data, so that I'm never looking at stale results.
76. As the office manager, I want the MCP server reachable only from my machine and not from websites, so that candidate data can't leak.
77. As the office manager, I want an export with headers like "name" and "position" to upload with no mapping step, so that a file from another system doesn't stop me.
78. As the office manager, I want case, spaces, underscores and plurals in headers ignored, so that "candidate_name" and "Candidate Name" are the same column.
79. As the office manager, I want small typos in headers forgiven, so that "Hirng Manager" still works.
80. As the office manager, I want the app to look at what's in a column when its header gives no clue, so that "Column 7" full of email addresses is read as Email.
81. As the office manager, I want to be asked only about a required field the app still can't settle, so that I never confirm guesses it already got right.
82. As the office manager, I want every answer the app decides remembered, so that next week's file matches exactly.
83. As the office manager, I want everyday status words read as the Statuses my rules name, so that "Offer Extended" follows the Offer Sent rule.
84. As the office manager, I want "Withdrawn" and "Declined" treated as final, so that closed applications never show as stuck.
85. As the office manager, I want status words the app can't settle to keep using the default rule, so that they're still checked.
86. As the office manager, I want to add, see and remove the words each rule is also called, so that I control how status words are read.
87. As the office manager, I want a word claimed by two rules refused, so that a status never follows two rules.
88. As the office manager, I want a built-in status word to stop applying when I delete its rule, so that removed rules stay removed.
89. As the office manager, I want a quiet notification after an upload with a link to what was matched, so that I can check the guesses without an extra step.
90. As the office manager, I want to reopen that report from the Upload history, so that I can check it later.
91. As the office manager, I want columns the app doesn't use kept with each application, so that nothing in my file is thrown away.
92. As the office manager, I want to click an application and see every field, including the other columns, so that I have the whole row in one place.
93. As the office manager, I want the other columns in the Manager summary but never in a Candidate email, so that internal notes don't reach candidates.
94. As the office manager, I want to be offered Smart Upload when the app opens until I install it or opt out, so that I find it without reading docs.
95. As the office manager, I want to keep working while Smart Upload downloads, with its progress in a corner, so that a large download never blocks Monday.
96. As the office manager, I want a stopped or failed download to leave nothing half-installed, so that the app never runs on a broken model.
97. As the office manager, I want to turn Smart Upload off or uninstall it in Settings, so that I can free the space.
98. As the office manager, I want Smart Upload to run on my computer with no network after the download, so that candidate data never leaves the machine.
99. As a connected agent (MCP), I want an alias-style export to upload as "saved", so that automated runs don't stall on questions.
100. As the office manager, I want to see which step my upload is on, so that I know it's working.
101. As the office manager, I want to close the processing dialog and keep working, with a notification that follows me until it's done, so that a big file doesn't hold me on one page.
102. As the office manager, I want the notification to tell me when the upload needs an answer and take me to it, so that it never stalls silently.
103. As the office manager, I want to search results by name, email, job, manager or status, so that I can find one application in a long list.
104. As the office manager, I want to filter by manager, stuck reason, status, job and days overdue, so that I see only what I'm working on.
105. As the office manager, I want to show on-time applications too, so that I can see a manager's whole pipeline, not just the stuck part.
106. As the office manager, I want a quick "Need action only" filter, so that I can fix bad dates in one pass.
107. As the office manager, I want to sort by any column, so that I can order the list by what matters right now.
108. As the office manager, I want to turn off grouping by manager, so that I can see the most overdue applications across everyone.
109. As the office manager, I want search and filters to carry over between Table, Cards and Bubbles and survive a refresh, so that I don't set them twice.

## Implementation Decisions

**Stack and runtime**
- TypeScript only. Astro 7 with the official Node adapter in standalone mode. React 19 islands for interactive UI. Tailwind and shadcn/ui (official Astro install). UI code follows bulletproof-React feature folders.
- Node 24.15 or newer, pinned in package engines and an nvmrc file. This version is the reason `node:sqlite` runs without an experimental warning. See ADR 0001.
- The server listens on 127.0.0.1:4321 with a strict port. If the port is taken, it stops with a clear message.
- Every npm script works on Windows, macOS and Linux: no POSIX-only shell syntax.
- No deployment, no Docker and no Python.

**Modules** (deep modules, small interfaces)
1. **File reader**: turns .csv or .xlsx (first sheet) into header + rows of raw strings. Excel date cells come out as serial numbers or ISO strings.
2. **Column mapper**: matches headers to fields in four ways, in order, each only for what the earlier ways left unsure: saved Column mapping and built-in Aliases (normalised: case, spaces, `_`, `-`, plurals); fuzzy spelling (1 edit for words of 4–7 letters, 2 for longer); cell clues (emails, dates, 0–100 numbers, repeated status words, repeated person names, mostly unique names); then the Smart Upload classifier if it is installed and on (applies at ≥70%). Clues never override a clear header match. Returns, per field, the header and how it was matched, the columns kept as extra details, and the required fields still unsure (missing or tied).
2a. **Status reader**: resolves a Status as written to the Status a rule names: exact rule name → exact never-stuck word → saved "Also called" Aliases → built-in Aliases (only while their target exists) → Smart Upload (≥70%, and only onto a Status a rule names, never onto a final status) → default rule. The Status as written is kept for display.
2b. **Smart Upload classifier**: an optional local model (`@receptron/laya`, ONNX on CPU) behind a small interface: `classifyColumns(columns) → { field, confidence }[]` and `classifyStatuses(words) → { status: <a Status a rule names> | "other", confidence }[]`. It is never offered a final status: in the prototype, unknown words like "Sourced" (0.94) and "On Hold" (0.76) landed on "closed" with high confidence, which would hide applications as never stuck. Loaded from the data folder only while an upload needs it, released a few minutes later. Installed all-or-nothing (temp folder → verify → move). Tests use the real model when installed locally and a stand-in with fixed answers otherwise; they never skip.
3. **Date reader**: tries an ordered list of known formats: ISO; `D Mon YYYY`; `Mon D, YYYY`; `Month D YYYY`; optional time; Excel serial numbers; slash/dot dates. It works out DD/MM vs MM/DD from evidence across the whole column. If there is no evidence and no answer has been given, it returns the question. Unparseable values become an Unreadable date flag that keeps the raw text.
4. **Normalizer**: drops rows identical in every field (and counts them). Keys Candidates by lowercased email, or by name when email is blank. Creates one Application per remaining row.
5. **Stuck engine**: a pure function of (Applications, Settings, as-of date) → results. It resolves the manager, matches the rule (status ignoring case → default rule; never-stuck list short-circuits), computes Days stuck and Days overdue, sets flags and adds re-application notes. It's the only place stuck logic lives.
6. **Severity scale**: (Days stuck, threshold) → a position on the gradient, from 0 (green, 0 days) to the threshold (orange) to 14+ days overdue (deep red, then stays). The UI maps the position to DESIGN.md tokens.
7. **Email composer**: (template, results, kind) → { subject, body }. It replaces placeholders and builds the .eml text.
8. **Storage**: `node:sqlite` with versioned migrations that run automatically on startup. The database file lives in a gitignored data folder. Only the repositories touch SQL.
9. **Application services** (the test seam): the single interface the HTTP API, and through it the UI, and the MCP tools all call. It runs the modules above together with storage.
10. **HTTP API**: thin Astro endpoints over the services, plus a "last changed" timestamp endpoint for the agent banner.
11. **MCP endpoint** (phase 2): one Astro endpoint using the MCP TypeScript SDK v2 stateless handler. It validates the Host and Origin headers, has no auth, and wraps the services one-to-one.
12. **UI features**: upload, results (table, cards, bubbles), email-templates, settings, mcp. Features don't import each other. Core modules (1–7) import nothing from storage or UI. Dependency rules enforce this.

**Application services interface** (decision-level shape)
```ts
collectUpload(input: { fileName: string; bytes: Uint8Array } | { csvText: string } | { filePath: string },
              answers?: { dateFormat?: "DMY" | "MDY"; columnMapping?: ColumnMapping; asOfDate?: string })
  → { status: "saved"; upload: UploadSummary } | { status: "needs_input"; questions: Question[] }
listUploads() → UploadSummary[]
deleteUploads(target: { uploadId: string } | { all: true }) → { deleted: number }
setAsOfDate(uploadId, isoDate) → UploadSummary
getStuckResults(uploadId, filter?: { manager?: string; flag?: Flag; includeOnTrack?: boolean })
  → { asOfDate; groups: Array<{ manager: string | "No hiring manager"; stuck: StuckResult[]; actionNeeded: StuckResult[]; onTrack?: StuckResult[] }> }
composeEmails(uploadId, request: { kind: "manager_summary"; manager?: string } | { kind: "candidate"; applicationId: string })
  → Array<{ manager?: string; applicationId?: string; subject: string; body: string; eml: string }>
getSettings() → Settings      saveSettings(patch) → Settings      resetSettings(section) → Settings
lastChangedAt() → string
startUpload(input, answers?) → { jobId }          uploadJob(jobId) → { stage: "reading" | "matching" | "statuses" | "smart" | "saving" | "done" | "needs_input" | "failed"; fileName; result?: collectUpload's result; message? }
getMatchReport(uploadId) → MatchReport          // what was matched, for the details dialog
smartUploadStatus() → { state: "not_installed" | "downloading" | "installed"; on: boolean; progress?: number; sizeBytes?: number; offerHidden: boolean }
installSmartUpload() · cancelSmartUpload() · uninstallSmartUpload() · setSmartUpload({ on?, offerHidden? })
```
StuckResult also carries `statusRead` (the Status a rule names, when it differs from the Status as written) and `extra` (other columns).

**Stored schema**
- `uploads`: id, file_name, uploaded_at, as_of_date, date_format (DMY | MDY | null), rows_read, duplicates_dropped
- `candidates`: id, name, email (unique when present)
- `applications`: id, upload_id → uploads (cascade delete), candidate_id → candidates, row_number, job_title, hiring_manager_raw, status_raw, status_date_raw, status_date (ISO or null), assessment_score (or null), extra (JSON: other columns, header → value)
- `uploads` also stores match_report (JSON: columns matched by another name, status words read by Alias, Smart Upload answers, number of other columns kept)
- Settings: each Stuck rule has `alsoCalled: string[]`; the never-stuck list has its own Aliases; Smart Upload state (installed, on, "don't show again").
- `settings`: key → JSON value (column_mapping, managers, stuck_rules, templates)
- `meta`: schema_version, last_changed_at
- Results are **never stored**. They're calculated on read from the current settings.

**Result shape**
```ts
StuckResult = { applicationId; candidateName; email; jobTitle; status; manager; daysStuck: number | null;
  threshold: number; daysOverdue: number | null; reason: "Not called" | "Not booked" | "Offer not answered" | "Idle" | null;
  nextAction: string | null; flags: Array<"Missing date" | "Unreadable date" | "Date in the future">;
  rawStatusDate: string; assessmentScore: number | null; note: string | null; severity: number }
```

**Rules**
- Days stuck = calendar days from status date to as-of date. An application is stuck when Days stuck > threshold (strictly greater).
- Days overdue = Days stuck − threshold.
- Default Stuck rules:

  | Status | Threshold | Stuck reason | Next action |
  |---|---|---|---|
  | Assessment Completed | 2 | Not called | Call the candidate |
  | Interview Requested | 3 | Not booked | Resend the booking link |
  | Offer Sent | 5 | Offer not answered | Follow up on the offer |
  | New candidate | 7 | Idle | Review the application |
  | Send Assessment | 7 | Idle | Remind the candidate to finish the assessment |
  | Interview Scheduled | 7 | Idle | Record the interview outcome |
  | default | 7 | Idle | Update the candidate's status |

  Never stuck: Rejected, Hired.
- Manager resolution:
  1. Use the row's hiring manager if present.
  2. Otherwise, use the job's manager if Managers & jobs lists the job under exactly one manager.
  3. Otherwise, use "No hiring manager".
- Flags: Missing date (blank), Unreadable date (no format matched), Date in the future (after as-of). Flagged applications go in `actionNeeded` and are never ranked by days.
- Re-application note: when another Application with the same candidate and job title has a later status date, the earlier stuck one gets "Also re-applied on <date>".
- Sort order:
  - Within a group: Action needed first, then Days overdue (high to low), then candidate name A–Z.
  - Table groups: manager A–Z, with "No hiring manager" last.
  - Cards: stuck count (high to low).
- Assessment score is shown only. It never affects rules or sorting.

**Email templates** (defaults are prefilled and editable, with Reset to default)
- **Manager summary** placeholders: `{manager_name}`, `{as_of_date}`, `{stuck_count}`, `{stuck_list}`, `{action_needed_list}`.
  - A `{stuck_list}` line reads `Candidate · Job title · Status · N days stuck · Stuck reason · Next action [· note]`.
  - A `{action_needed_list}` line reads `Candidate · Job title · Flag · raw date`.
- **Candidate email** templates come in one per Stuck reason, with placeholders `{candidate_first_name}`, `{candidate_name}`, `{job_title}`, `{days_stuck}`. The Not booked default asks the candidate to reply with a time that suits them, so it needs no booking link.
- Drafts are a subject and body only, with no recipient. The .eml file has the Subject header and body set, with To empty.

**HTTP API contract** (local only)
- `POST /api/uploads`, `GET /api/uploads`, `DELETE /api/uploads/:id`, `DELETE /api/uploads`
- `PATCH /api/uploads/:id` (as-of date)
- `GET /api/uploads/:id/results`
- `POST /api/uploads/:id/emails`
- `GET|PATCH /api/settings`, `POST /api/settings/reset`
- `GET /api/last-changed`

Each endpoint maps one-to-one to a service.

**MCP tools** (phase 2; same services)
- `stk_collect_hiring_data` (csv_text | file_path, plus optional answers): returns either saved or needs_input with questions.
- `stk_delete_hiring_data` (upload_id | all)
- `stk_get_stuck_candidates` (upload_id defaults to the latest; manager?, flag?)
- `stk_compose_emails` (kind, manager? | application_id?)
- `stk_get_settings` (read only)

There's no tool for editing settings. "Organize" isn't a separate tool, because results are calculated on read.

**MCP connect** (phase 2)
- Detection checks each agent's config folder and CLI:
  - Claude Code: user config, project `.mcp.json`
  - Codex: user config.toml, project config for trusted projects only
  - Cursor: user/project mcp.json
  - VS Code/Copilot: user mcp-config, workspace `.mcp.json`
  - Claude Desktop: copy-only, using a stdio bridge, because its remote connectors can't reach localhost
- One click merges an `http` server entry named `stuck-candidates` pointing to the local MCP URL into the user-level config. It never overwrites other entries, and it writes a backup first.
- Under Advanced: a project folder chosen by pasted path, with a preview of the change before it's written.

**Agent change banner**: the UI polls the last-changed endpoint every 5 seconds while visible. When it changes and the change wasn't made by this tab, the UI shows "Your agent added a new upload · View it". It never swaps the view on its own.

**Agent ownership**
- Claude Opus builds the docs, the scaffold and the first UI skeleton: shell, tokens, Upload, Results table.
- Astra (gpt-6.2-astra) builds the core modules, storage/API and the UI features that follow the skeleton.
- Sol (gpt-6.2-sol) handles light fixes.
- Opus reviews every branch before merge.

## Testing Decisions

- **What a good test is:** it calls a public interface and checks what the caller would see: returned results, composed emails, stored state read back through the same interface. It never asserts on private functions, SQL or component internals. Refactors that don't change behavior must not break tests.
- **Seam 1, application services (main):** Vitest calls the application services against a real `node:sqlite` database in a fresh temp folder per test, deleted afterwards. This one seam covers the file reader, mapping, dates, normalizing, storage, recalculating on read, the stuck engine, severity and the email composer. MCP tools are thin wrappers over the services, so they're covered by the same tests.
- **Seam 2, browser (Playwright):** one flow. Upload the sample → Results shows 3 manager groups → open Dana Wu's summary → copy the body → it matches the composed email. This proves the UI wiring and the copy/download actions work.
- **No other seams.** Core modules get no separate unit tests unless a bug can't be reproduced through Seam 1.
- **Golden test:** the sample export (in the docs reference folder), as-of 2026-11-30, default settings. Expected:
  - **Upload:** 47 rows read · 1 duplicate dropped · 46 Applications · 42 active · date format MDY found from evidence (no question).
  - **Dana Wu:** 12 stuck + 2 Action needed (Pia Lee, Quinn Santos: Missing date). Order: Pia Patel (Offer not answered, 14 overdue) → Kai Lopez (Idle, 13) → Ana Kim (12) → Nia Brown (11) → Dev Garcia (10) → Omar Patel (Not called, 9) → Sam Santos (9) → Carla Garcia (7) → Tara Lee (4) → Ana Patel (2) → Ivan Santos (2) → Lena Smith (1).
  - **Mike Torres:** 6 stuck + 2 Action needed (Lena Lee HVAC, Carla Nguyen). Order: Kai Brown (Not booked, 16) → Rosa Lopez HVAC (Not called, 16) → Lena Lee Plumber (Not booked, 12) → Hana Lee (Idle, 11) → Rosa Lopez Plumber (Idle, 6, "Also re-applied on 28 Nov 2026") → Tara Reyes (Offer not answered, 1, "Also re-applied on 30 Nov 2026").
  - **No hiring manager:** 5 stuck + 1 Action needed (Eli Kim: Missing date). Order: Hana Nguyen (8) → Hana Smith (7) → Eli Garcia (6) → Ben Kim (5) → Lena Lee Electrician (3).
- **Behavior tests through Seam 1:**
  - an all-≤12 slash-date file returns needs_input, and answering it saves
  - DD/MM evidence
  - Excel serial dates from .xlsx
  - unreadable and future dates are flagged
  - alias, fuzzy and cell-clue headers save with no question, and the answers are remembered next time
  - a file with no name-like column returns needs_input for Candidate name only; two equally likely columns return needs_input for that field only
  - Smart Upload answers apply at ≥70% and count as unsure below (real model when installed, stand-in otherwise)
  - "Offer Extended" follows Offer Sent, "Withdrawn" is never stuck, an unknown word uses the default rule, and deleting a rule turns off its built-in Aliases
  - a word in two rules' "Also called" is refused on save
  - other columns are stored per Application, returned by MCP and Copy details, included in the Manager summary and absent from Candidate emails
  - adding Electrician under Dana Wu moves the 5 applications to her straight away
  - a job under two managers leaves blank rows as "No hiring manager"
  - editing a threshold changes results for an existing upload
  - deleting an upload removes its applications
  - template edit and reset
  - .eml output has a subject and no recipient
  - (browser) search, each filter, chips and Clear all, sort cycle per column, Group by manager off, and filters kept across views and after a refresh
  - exactly 2 days isn't stuck and 3 days is (Not called boundary)
- **Also run in CI-like local checks:** dependency rules (core imports nothing from storage or UI; features don't import each other), type check and lint.
- **Prior art:** none yet. This is a new repo. These tests become the pattern.

## Out of Scope

- Any integration with the hiring platform (API pull, webhooks). This is a standalone app.
- Sending email, SMTP, and storing manager or candidate email addresses as recipients.
- Sign-in, multiple users, roles.
- Deployment, Docker, hosting, Python.
- Comparing uploads across weeks ("stuck 2 weeks in a row"). History is kept, but v1 doesn't compare it.
- Editing settings through MCP.
- Business-day or holiday calendars.
- Browser folder picking for the MCP project connect (paths are pasted).
- Headers in languages other than English, splitting one name column into first and last name, and multi-sheet .xlsx.
- Bubbles view in v1 (it ships in v1.1). MCP is phase 2.

## Further Notes

- **Tell the customer:** the 2-day (Not called) and 3-day (Not booked) thresholds are our assumptions. Their request only gave "more than a week". All thresholds are editable.
- **Confirm with the customer:** "Send Assessment" is read as "assessment sent, waiting on the candidate".
- **Output format rationale for the customer:** an in-app dashboard (HTML) for triage plus prefilled email drafts per manager. The office manager stays in control of what gets sent, and there are no credentials to manage.
- **Docs to write next, before any code:** GLOSSARY.md, ADR 0001 (SQLite via `node:sqlite`), DESIGN.md (60 white / 30 neutral / 10 accent, severity gradient tokens, components; antislop DURING, ui-ux-pro-max), EXPERIENCE.md (copy and layout per page, following the UX writing guide), and replacing `{Product}` with "Stuck Candidates" in the UX writing guide.
- **Smart Upload** is the one feature that uses the network: once, to download the model from Hugging Face. After that it runs offline from the data folder. Its model runtime has only been checked on macOS.
- **Reference test files:** the `test-*.csv` files in the docs reference folder were made by four models given only the field list, with no tools or context. They are extra reference files; no test depends on them.
- **The sample export** in the docs reference folder is the golden test input and gets committed with the docs.
