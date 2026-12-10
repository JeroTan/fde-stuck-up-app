# Stuck Candidates: experience

The layout and every word on every screen. Visual tokens are in DESIGN.md, and behavior is in SPEC.md. Copy follows the UX writing guide:
- "We" is Stuck Candidates and "you" is the Office Manager.
- Sentence case, digits for numbers, and no exclamation marks.
- No em dashes and no alarm words (error, failed, invalid).
- Dates are shown as `30 Nov 2026`.

## Shell (every page)

```
┌────────────┬──────────────────────────────────────────────┐
│ Stuck      │  <h1 page title>              [page action]  │
│ Candidates │  [agent banner, phase 2, reserved space]     │
│            │                                              │
│ Upload     │  page content                                │
│ Results    │                                              │
│ Email      │                                              │
│ templates  │                                              │
│ Settings   │                                              │
│ MCP*       │                                              │
└────────────┴──────────────────────────────────────────────┘
* MCP appears only once phase 2 ships (R-24: no nav to pages that don't exist).
```

- **Browser title:** `<Page> · Stuck Candidates`
- **Narrow screens:** a top bar with "Stuck Candidates" and a **Menu** button.
- **Skip link** (first focusable element): "Skip to main content"

## Upload (home)

**Title:** Upload

**Layout:** a drop zone across the full content width (the focal point), with Upload history below it.

| State | Copy |
|---|---|
| Drop zone, resting | **Drop this week's export here** · CSV or Excel (.xlsx) · button: **Choose file** |
| Drag over | **Drop to upload** |
| Reading | Reading your file… (skeleton rows where the summary will appear) |
| Wrong type | This file type isn't supported. Choose a .csv or .xlsx file. |
| Empty file | We couldn't find any rows in this file. Check that it's the applicant export and try again. |
| Required column still unclear | We couldn't tell which column holds Status. Pick it to continue. → opens Column mapping for that field only |
| Unreadable file | We couldn't read this file. Save it again as .csv or .xlsx and try again. |

**Column mapping step** (only when a required field is still unclear after matching)
- **Title:** Match your columns
- **Intro:** We matched the rest of your columns. Pick the column for the field below. We'll remember your choice.
- **Rows:** only the unclear required fields: Candidate name · Job title · Status
- Each row is a dropdown labeled with the field name. The empty option reads "Not in this file".
- **Inline message** on a required field left empty: Choose the column for Job title.
- **Button:** **Save and continue**

**Date question** (only when slash dates give no clue)
- **Title:** Which date format does this file use?
- **Body:** Your file has dates like 11/12/2026. We need to know how to read them.
- **Choices:** **12 November 2026 (month first)** · **11 December 2026 (day first)**
- **Note:** We'll use this for every date in this file.

**Upload summary**
- **Title:** {file name}
- **Lines:**
  - 47 rows read
  - 46 applications
  - 1 duplicate row removed
  - 5 need action (missing or unreadable dates)
- **As-of date:** As of `30 Nov 2026` · button: **Change date**
  - **Helper text:** Days stuck are counted up to this date.
- **Primary button:** **See stuck candidates**

**Processing dialog** (opens as soon as a file is chosen or dropped)
- **Title:** Processing {file name}
- **Steps** (one line, the current step only, with a progress bar that moves step by step): Reading your file… · Matching columns… · Reading status words… · Saving…
  - While Smart Upload is working, the step reads: Smart Upload is reading unfamiliar columns…
- **Buttons:** **Keep working** (closes the dialog; processing continues) · ✕ does the same
- **Quick uploads:** if processing finishes within about 1 second, the dialog closes straight into the result. It never flashes.

**Processing notification** (bottom right, after the dialog is closed)
- **Text:** Processing {file name} · {current step}
- Stays on every page until processing ends. Clicking it reopens the dialog.
- **Done:** becomes the "Upload organized" notification below.
- **Needs an answer:** We need one answer to finish {file name}. **Answer now** → opens the question (Column mapping or date format).
- **Problem:** We couldn't finish {file name}. {the same plain error the upload page shows} **Try again**

**"Upload organized" notification** (bottom right, after every upload that needed matching)
- **Text:** **Upload organized** · We matched {N} columns and {M} status words. **See what changed**
- When everything matched exactly: **Upload organized** · Every column matched your saved names.
- Fades after 10 seconds; stays while the pointer is over it. **See what changed** opens the dialog below.

**"How this file was read" dialog**
- **Title:** How we read {file name}
- **Section "Columns":** one line each, only for columns matched by another name: `name → Candidate name`. A model answer carries the tag **Smart Upload**.
- **Section "Status words":** `Offer Extended → Offer Sent` · `Withdrawn → Never stuck`. Words with no match: `Screening → Any other status (7 days)`
- **Section "Other columns":** Kept {N} other columns with each application: Notes, Source. You can see them in each application's details.
- **Links:** **Change column matches** (Settings > Column mapping) · **Change status words** (Settings > Stuck rules)
- **Button:** **Close**

**Upload history**
- **Heading:** Past uploads
- **Row:** {file name} · uploaded {date} · as of {date} · {N} stuck · **Open** · **How this file was read** · **Remove**
- **Remove dialog:** Remove this upload? Its applications will be deleted from this computer. → **Remove upload** · **Keep it**
- **Empty:** No uploads yet. Your first export will show up here.

**Smart Upload dialog** (opens when the app starts, until installed or hidden)
- **Title:** Smart Upload
- **Body:** Smart Upload reads unfamiliar column names and status words for you, so fewer uploads stop to ask. It runs on this computer. The download is about 1.7 GB.
- **Checkbox:** Don't show this again
- **Buttons:** **Download** · **Not now**
- **Helper under the checkbox:** You can download it later in Settings.
- **Downloading (in the dialog):** progress bar · Downloading Smart Upload… {received} of 1.7 GB · **Close** (download keeps going) · **Cancel download**
- **Notification (bottom left, after closing the dialog):** Downloading Smart Upload · {percent}% · **Cancel**
- **Done:** Smart Upload is ready. Your next upload will use it.
- **Failed or stopped:** The download stopped, so nothing was installed. **Retry**

## Results

**Title:** Results (matches the sidebar label; the app name already sits above it)
**Header row:**
- An upload picker labeled "Upload", showing `{file name}, as of 30 Nov 2026`
- A view switch: **Table** | **Cards** | **Bubbles**
- The legend: On track → Stuck → Very overdue, drawn with the threshold notch

| State | Copy |
|---|---|
| No uploads | Upload an export to see who is stuck. → **Go to Upload** |
| Loading | Working out who is stuck… |
| Nobody stuck | Nobody is stuck as of 30 Nov 2026. Every active application is within its time limit. |
| Load problem | We couldn't load these results. Try again. → **Try again** |

### Search, filters and sort (toolbar above Table, Cards and Bubbles)
- **Search box:** label "Search results" · placeholder "Name, email, job, manager or status"
- **Filter buttons** (each opens a checklist with a search box when the list is long): **Hiring manager** · **Stuck reason** · **Status** · **Job title** · **Days overdue** (two number fields: "From" and "To")
- **Toggles:** **Need action only** · **Show on time too**
- **Active filter chips:** "Manager: Dana Wu ✕" · "Overdue: 7+ days ✕" · link **Clear all**
- **Group header with filters on:** 4 of 12 stuck · 1 of 2 need action
- **Sort:** column headers are buttons. Accessible name: "Sort by Days overdue". Current state is read out: "sorted high to low" / "sorted low to high".
- **Switch (Table only):** **Group by manager** (on by default). Off adds a **Hiring manager** column.
- **No matches:** Nothing matches your search or filters. → **Clear all**
- **On-time rows** (when "Show on time too" is on): Days overdue cell reads "On time · {N} days left"; Stuck reason and Next action are empty.

### Table view

One section per Hiring Manager, A–Z, with No hiring manager last.

- **Group header:**
  - **{Manager name}**
  - 12 stuck · 2 need action
  - Secondary button **Draft summary**
- **Columns, in deciding order:** Candidate · Days overdue · Stuck reason · Next action · Status · Days stuck · Job title · Score · Note · ⋯
  - Days overdue sits second because it's the column the reader decides on.
- **Need-action rows** come first in each group:
  - Candidate
  - Flag label: **Missing date**, **Unreadable date: "13/45/2026"** or **Date in the future**
  - Next action: **Check the status date in your hiring system**
- **Days overdue cell:** threshold notch + "13 days overdue". One day reads "1 day overdue".
- **Note cell:** Also re-applied on 28 Nov 2026
- **Group with nothing stuck but some flags:** shows only the need-action rows.
- **Filtered to nothing:** see "No matches" under Search, filters and sort.

### Cards view

Cards are sorted by stuck count, most first.

- **Card:**
  - **{Manager name}**
  - 12 stuck of 19 active
  - Overlapping initials, with need-action applications first, then the most overdue, then those on track
  - `Most overdue: Pia Patel, 14 days`, or `Everyone is on track` when none are stuck. Append ` · 2 need action` when two applications are flagged.
- **Accessible name** of the card button: "Dana Wu, 12 stuck of 19 active. Open list."
- **Side panel:**
  - **Title:** {Manager name}
  - **Sub:** 12 stuck · 2 need action · as of 30 Nov 2026
  - **Sections:**
    - **Need action**: flag rows
    - **Stuck, most overdue first**: bars labeled `Pia Patel · Customer Service Rep · 14 days overdue`
    - **On track**: collapsed by default, with a count
  - **Buttons:** **Draft summary** (primary) · ✕ ("Close list")

### Bubbles view (v1.1)

The toolbar shows `{N} active applications · {S} stuck` for the current selection. The **Manager** filter starts with **All managers**, followed by names A to Z, with **No hiring manager** last. Reloading keeps the view and filter. An empty selection reads `No active applications for {manager}.`

Hover or focus a bubble to see the candidate name, job title and manager, status, and (when stuck) the reason and next action. For example:

> Pia Patel<br>
> Customer Service Rep · Dana Wu<br>
> 14 days overdue<br>
> Offer not answered · Follow up on the offer

The chart's accessible name is `Bubble chart of 42 active applications, 23 stuck`. Each bubble has a name such as `Pia Patel, Customer Service Rep, 14 days overdue`. On-track applications use “on track” and flagged applications use the flag label. Click, Enter, Space, right-click or Shift+F10 opens the row menu. On-track applications show “Not stuck yet” beside the disabled candidate email action.

**List of everyone in this chart ({N})** opens an ordered list such as `Pia Patel · Customer Service Rep · 14 days overdue`. Both the list and keyboard focus order put flags first, then the most overdue, then on-track applications. Ties sort by candidate name.

### Row menu (⋯ or right-click)

- **Button accessible name:** More actions for {candidate}
- **Items:** Draft email to candidate · Copy candidate details · Show in manager's list
- **Copy candidate details** places this text on the clipboard: `Kai Lopez · kai.lopez@example.com · Office Assistant · Interview Scheduled since 10 Nov 2026 · 13 days overdue`
- **Confirmation** (live region): Copied Kai Lopez's details
- When the application has other columns, the copied text adds them after a line break: `Notes: Called twice · Source: LinkedIn`

### Application details panel (click any application)
- **Title:** {candidate name}
- **Lines:** Email · Job title · Hiring manager · Status: {as written}, read as {Status} (the "read as" part only when they differ) · Status date · Days stuck · Days overdue · Stuck reason · Next action · Notes and flags
- **Section:** Other columns from your file · one line each: `Notes: Called twice`
  - **Empty:** Your file had no other columns.
- **Close:** ✕ ("Close details") or Esc

## Email draft dialog

- **Title (Manager summary):** Summary for {Manager name}
- **Title (Candidate email):** Email to {Candidate name}
- **Labels:** Subject · Body (read-only previews)
- **Buttons:** **Copy subject** · **Copy body** · **Download .eml** · **Next manager** (manager summaries only, hidden on the last one)
- **Copied state on button:** Copied
- **Helper line:** To edit the wording for every email, go to Email templates.
- **No-recipient note:** The email has no recipient yet. Add one in your mail app.

## Email templates

**Title:** Email templates
**Layout:** a list of templates on the left (Manager summary · Candidate emails: Not called, Not booked, Offer not answered, Idle). On the right: the editor with Subject, Body, placeholder chips and a live preview based on the latest upload.

- **Placeholder chips** insert a placeholder at the cursor:
  - Manager summary: {manager_name} {as_of_date} {stuck_count} {stuck_list} {action_needed_list}
  - Candidate: {candidate_first_name} {candidate_name} {job_title} {days_stuck}
- **Buttons:**
  - **Save template**
  - **Reset to default**, which asks: "Reset this template? Your changes will be replaced with the original wording." → **Reset template** · **Keep my changes**
- **Saved:** Template saved
- **Unknown placeholder:** We don't recognize {manger_name}. Check the spelling or pick a placeholder below.
- **Preview with no uploads:** Upload an export to preview this email with real names.

### Default templates

Rendering rules:
- `{stuck_list}` renders one line per stuck application, most overdue first.
- `{action_needed_list}` renders its own lead-in line and list, or nothing at all when no application needs action. That way the email never shows an empty section.
- For the No hiring manager group, `{manager_name}` renders as "there".

**Manager summary**

```
Subject: Your stuck candidates, as of {as_of_date}

Hi {manager_name},

These {stuck_count} applications have waited longer than usual as of {as_of_date}. Most overdue first:

{stuck_list}

{action_needed_list}

Could you take the next action on each one this week? Reply if any are already handled.

Thanks
```

A `{stuck_list}` line:
`- Kai Lopez · Office Assistant · Interview Scheduled · 20 days stuck · Idle · Record the interview outcome`

Lead-in for `{action_needed_list}`:
`These need their status date checked before we can tell how long they've waited:`

**Candidate email: Not called**
```
Subject: Your {job_title} assessment: next step

Hi {candidate_first_name},

Thanks for completing the assessment for the {job_title} role. We'd like to talk with you about the next step. What times work for a short call this week?

Thanks
```

**Candidate email: Not booked**
```
Subject: Booking your {job_title} interview

Hi {candidate_first_name},

We invited you to interview for the {job_title} role and haven't seen a booking yet. Reply with 2 or 3 times that suit you this week and we'll confirm one.

Thanks
```

**Candidate email: Offer not answered**
```
Subject: Your {job_title} offer

Hi {candidate_first_name},

We're checking in on the offer we sent for the {job_title} role. If you have questions, reply and we'll answer them. Let us know your decision when you're ready.

Thanks
```

**Candidate email: Idle**
```
Subject: Your {job_title} application

Hi {candidate_first_name},

We're still working on your application for the {job_title} role and wanted to keep you updated. We'll contact you about the next step.

Thanks
```

## Settings

**Title:** Settings
**Tabs:** Managers and jobs · Stuck rules · Column mapping · Smart Upload

### Managers and jobs
- **Intro:** We use this only when a row has no hiring manager. If a job is listed under one manager, we fill it in. If it's under more than one, or none, it goes to No hiring manager.
- **Block per manager:** **{Manager name}** · job chips, each with a remove button ("Remove Plumber from Mike Torres") · **Add job**
- **Section:** Jobs with no hiring manager · chips · **Add to…** (menu of managers)
- **Button:** **Add manager** → a field labeled "Manager name" · **Save manager**
- **Empty:** No managers yet. Upload an export and we'll list the managers we find.
- **After a change:** Saved. Results now use this for every upload.

### Stuck rules
- **Intro:** An application is stuck when it stays in a status for more days than its rule allows.
- **Columns:** Status · Stuck after (days) · Stuck reason · Next action · Remove
- **Default row label:** Any other status
- **Never-stuck list:** Never stuck: Rejected, Hired · **Edit**
- **Also called** (under each rule and under the never-stuck list): a field labeled "Also called" · helper: Other words your exports use for this status, separated by commas.
  - Words saved from an upload show here like any other word and can be removed.
  - **Validation:** "Offer" is already used by Offer Sent. Use each word once.
- **Buttons:** **Add rule** · **Save rules** · **Reset to default**
- **Validation:** Enter a number of days from 1 to 365. · This status already has a rule.
- **Preview line:** under each rule, a threshold notch showing where today's applications in that status fall

### Column mapping
- Same form as the upload step, with the title **Column mapping**, showing every field.
- **Intro:** We match these headers automatically. Change them if your export uses different names.

### Smart Upload
- **Not installed:** Smart Upload reads unfamiliar column names and status words for you. It runs on this computer. About 1.7 GB. · **Download** (same progress bar as the dialog)
- **Installed:** switch labeled **Use Smart Upload** · Uses {size} on this computer. · **Uninstall**
- **Uninstall dialog:** Uninstall Smart Upload? Uploads will still work with word matching. → **Uninstall** · **Keep it**
- **Off:** Smart Upload is off. Uploads use word matching only.

## MCP (phase 2)

**Title:** Connect your AI agent
**Intro:** Let your agent upload exports, check who is stuck and draft emails for you. Your data stays on this computer.

- **Detected agents:** one row each: **Claude Code** · Found on this computer · **Connect**
- **After connecting:** Connected. Restart Claude Code to use it.
- **Already connected:** Connected · **Disconnect**
- **Nothing found:** We didn't find a supported agent on this computer. Open Advanced to set one up by hand.
- **App not reachable from the agent** (port in use at start-up, shown in the terminal, not the UI): Port 4321 is already in use. Close the other app using it, then run npm start again.

**Advanced** (collapsed): "Connect a project, or set up by hand"
- **Project folder** field, labeled "Project folder path" (helper: Paste the full path, like C:\Users\you\projects\hiring) → **Preview change** → shows the exact lines we'll add → **Add to project** · **Cancel**
- **Copy setup:** a snippet per agent with **Copy**
- **Claude Desktop:** Claude Desktop can't reach this computer's address directly. Copy this bridge setup into its config file. → **Copy**

**Agent banner (any page):** Your agent added a new upload. **View it** · ✕ ("Dismiss")

## Words we use (one word per concept)

| Use | Not |
|---|---|
| Upload (the file in this app) | import, batch |
| Application | record, entry |
| Hiring manager | manager owner, recruiter |
| Stuck · Days stuck · Days overdue | idle days, score |
| Need action (UI label for Action needed) | error, invalid |
| Remove | delete (in UI copy) |
| Draft | generate, compose (in UI copy) |
| Smart Upload | AI, model, Laya (in UI copy) |
| Also called | alias, synonym (in UI copy) |
| Other columns | extra details, metadata (in UI copy) |
