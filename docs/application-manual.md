# Stuck Candidates manual

Stuck Candidates helps an Office Manager answer one question every week: which job applications are waiting too long, and who needs to act on them?

You upload the applicant export from your hiring platform. We work out which applications are stuck, why, for how many days and what should happen next, grouped by Hiring manager. Then we write an email draft for each Hiring manager that you can copy into your mail app.

Everything runs on your computer. Nothing is sent anywhere unless you download Smart Upload, which is optional.

## Contents

- [A typical week](#a-typical-week)
- [Words you'll see](#words-youll-see)
- [Start and stop the app](#start-and-stop-the-app)
- [Upload this week's export](#upload-this-weeks-export)
- [How we decide an application is stuck](#how-we-decide-an-application-is-stuck)
- [Read the results](#read-the-results)
- [Send the emails](#send-the-emails)
- [Change how the app works](#change-how-the-app-works)
- [Let your AI agent do it](#let-your-ai-agent-do-it)
- [Your data](#your-data)
- [If something doesn't work](#if-something-doesnt-work)

## A typical week

1. Export this week's applicants from your hiring platform as .csv or .xlsx.
2. Start Stuck Candidates and drop the file on the **Upload** page.
3. Check the upload summary, then select **See stuck candidates**.
4. Go through each Hiring manager's list. Fix anything marked **Need action** in your hiring platform.
5. Select **Draft summary** for each Hiring manager, copy the email into your mail app and send it.
6. For a candidate who has been waiting, open the row menu and select **Draft email to candidate**.

The first upload may ask you one or two questions about your file. We remember your answers, so later uploads of the same export usually need none.

## Words you'll see

| Word | What it means |
|---|---|
| Application | One row of your export: one candidate applying for one job. An application is stuck, not a person. |
| Status | The step an application is in, like Interview Requested or Offer Sent. |
| Status date | The day the application moved into its current status. |
| As-of date | The day we count up to. It's the day you upload, unless you change it. |
| Days stuck | Calendar days from the status date to the as-of date. |
| Stuck rule | How many days a status may last before the application counts as stuck. |
| Days overdue | How many days past its stuck rule an application is. Lists are sorted by this. |
| Stuck reason | Why it's stuck: Not called, Not booked, Offer not answered or Idle. |
| Next action | The step that would move the application forward, like "Call the candidate". |
| Need action | An application we can't judge because its status date is missing, unreadable or in the future. |
| No hiring manager | The group for applications whose Hiring manager we couldn't work out. You handle these. |

## Start and stop the app

You need Node.js 24.15 or newer. The [README](../README.md#run-it) has the details for each computer.

| Your computer | Start | Stop |
|---|---|---|
| macOS or Linux | `./start.sh` | `./stop.sh` |
| Windows | double-click `start.cmd` | double-click `stop.cmd` |

Once it's running, open http://127.0.0.1:4321 in your browser. The first start takes a few minutes because it installs what the app needs. Later starts are quicker.

The sidebar has 5 pages: **Upload**, **Results**, **Email templates**, **Settings** and **MCP**. On a phone-sized window, they're under **Menu**.

### Smart Upload, the first time you start

A **Smart Upload** dialog opens when the app starts. Smart Upload reads column names and status words our built-in matching doesn't recognize, so fewer uploads stop to ask you. It's a one-time download of about 1.7 GB, and after that it runs on your computer with no network connection.

- Select **Download** to get it now. You can close the dialog and keep working. Progress moves to the bottom-left corner.
- Select **Not now** to skip it this time.
- Tick **Don't show this again** to stop the dialog appearing. You can still download it later in **Settings > Smart Upload**.

The app works fully without Smart Upload.

## Upload this week's export

On the **Upload** page, drop your file on **Drop this week's export here**, or select **Choose file**. We accept .csv and .xlsx files.

### What your file needs

We need 3 columns to give you results: **Candidate name**, **Job title** and **Status**. These help too:

- **Status date**, to count days stuck
- **Hiring manager**, to group the lists
- **Email**, to link rows that belong to the same person
- **Assessment score**

Your columns don't need these exact names. We recognize everyday names like "Name", "Applicant", "Position" or "Stage", small typos, and what's in the cells (an email address, a date, a score). Columns we don't use are kept with each application, and you can see them in its details.

### While we read it

A **Processing** dialog shows each step: reading your file, matching columns, reading status words, then saving. Small files finish in about a second and the dialog doesn't appear.

Select **Keep working** to close it. A notification in the bottom-right corner follows the progress on every page, and you can select it to open the dialog again.

### If we need an answer

We only stop to ask when we can't work something out:

- **Match your columns** appears when we can't tell which column holds Candidate name, Job title or Status. Pick the column and select **Save and continue**. We'll remember your choice.
- **Which date format does this file use?** appears when dates like 11/12/2026 could be read either way. Choose month first or day first. We use your answer for every date in that file.

If you closed the dialog, the notification says **We need one answer to finish** your file. Select **Answer now**.

### The upload summary

When the upload is done, you'll see:

- how many rows we read
- how many applications that makes
- how many duplicate rows we removed (rows identical in every column)
- how many applications need action

The summary also shows the **as-of date**. Days stuck are counted up to this date. If you're uploading last week's export, select **Change date** and pick the day it was exported.

Select **See stuck candidates** to go to Results.

### See how we read your file

After an upload that needed matching, an **Upload organized** notification appears in the bottom-right corner for 10 seconds. Select **See what changed** to see:

- which of your columns we matched to which field
- which status words we read as which status (for example, Offer Extended → Offer Sent)
- which other columns we kept

Answers from Smart Upload carry a **Smart Upload** tag. If something is wrong, use the links to fix it in Settings.

You can open this again any time from **Past uploads** on the Upload page, with **How this file was read**.

### Past uploads

Every upload is kept under **Past uploads**, newest first. For each one, you can:

- **Open** its results
- see **How this file was read**
- **Remove** it, which deletes its applications from your computer

## How we decide an application is stuck

An application is stuck when it stays in one status for more days than its stuck rule allows. These are the rules you start with:

| Status | Stuck after | Stuck reason | Next action |
|---|---|---|---|
| Assessment Completed | 2 days | Not called | Call the candidate |
| Interview Requested | 3 days | Not booked | Resend the booking link |
| Offer Sent | 5 days | Offer not answered | Follow up on the offer |
| New candidate | 7 days | Idle | Review the application |
| Send Assessment | 7 days | Idle | Remind the candidate to finish the assessment |
| Interview Scheduled | 7 days | Idle | Record the interview outcome |
| Any other status | 7 days | Idle | Update the candidate's status |

For example, a candidate who completed the assessment 5 days before the as-of date has been stuck for 5 days. The rule allows 2, so they're 3 days overdue and the next action is "Call the candidate".

You can change any of these in **Settings > Stuck rules**.

Some applications are never stuck:

- **Rejected** and **Hired** applications are finished.
- Everyday words for a finished application count as finished too: Withdrawn, Declined, Not selected and Offer accepted.

Other everyday words follow the matching rule. For example, "Offer Extended" follows Offer Sent, and "Interviewing" follows Interview Scheduled. A word we don't recognize uses the 7-day rule for any other status.

### Need action

When an application's status date is missing, unreadable or later than the as-of date, we can't count its days. Instead of dropping it, we list it first under **Need action** with the reason, like **Missing date**. The next action is to check the status date in your hiring system.

### No hiring manager

When a row has no Hiring manager, we look at **Settings > Managers and jobs**. If the job is listed under exactly one manager, we use that manager. Otherwise the application goes to **No hiring manager**, and it's yours to follow up.

### Re-applications

If the same candidate applies for the same job again, both applications stay. The older one, if stuck, gets a note like "Also re-applied on 28 Nov 2026".

## Read the results

The **Results** page shows one upload at a time. Pick a different one from **Upload** at the top. The color bar beside it shows how the colors work: green is on track, amber is close, and red is stuck or very overdue.

There are 3 ways to see the same results. Choose one with **Table**, **Cards** or **Bubbles**.

### Table

One section for each Hiring manager, A to Z, with **No hiring manager** last. Each section header shows how many applications are stuck and how many need action, with a **Draft summary** button.

Inside a section, applications that need action come first, then stuck applications with the most overdue at the top. The columns are Candidate, Days overdue, Stuck reason, Next action, Status, Days stuck, Job title, Score and Note.

### Cards

One card for each Hiring manager, with the most stuck applications first. Each card shows how many of their active applications are stuck and who is most overdue. Select a card to see that manager's full list in a side panel, split into Need action, Stuck and On track.

### Bubbles

One bubble for each active application. Bigger, redder bubbles are more overdue and gather in the middle. Point at or focus a bubble to see who it is and what to do. Select **List of everyone in this chart** for the same applications as a plain list.

### Application details

Select any application in any view to open its details: email, job title, Hiring manager, status, status date, days stuck, days overdue, stuck reason and next action.

If your file used a different word for the status, you'll see both, for example "Offer Extended, read as Offer Sent". Columns we didn't use are listed under **Other columns from your file**.

### Row menu

Open **⋯** on a row, or right-click it, for:

- **Draft email to candidate**, for stuck applications
- **Copy candidate details**, which copies one line with name, email, job, status and days overdue, plus any other columns
- **Show in manager's list**

### Search, filters and sort

When the lists get long, use the toolbar above the results. It works the same in Table, Cards and Bubbles.

- **Search** by name, email, job title, Hiring manager or status.
- **Filter** by **Hiring manager**, **Stuck reason**, **Status**, **Job title** or a **Days overdue** range.
- **Need action only** shows only applications that need action.
- **Show on time too** adds applications that aren't stuck yet, with how many days they have left.
- **Group by manager** (Table only) turns the sections on or off. With it off, you get one list with a Hiring manager column.
- Select a column header to sort high to low. Select it again for low to high, and a third time to go back to the usual order. On a narrow window, use **Sort by** instead. Applications that need action always stay at the top.

Each filter you turn on appears as a chip that you can remove. **Clear all** removes them all. Your search and filters are kept in the page address, so switching views, reloading the page or sharing the link keeps them.

## Send the emails

We write the drafts. You send them from your own mail app. The app never sends email itself.

### Manager summary

Select **Draft summary** on a Hiring manager's section or card. The draft lists their stuck applications, most overdue first, with the stuck reason and next action for each. Applications that need action get their own short list.

In the draft dialog:

- **Copy subject** and **Copy body** copy each part, to paste into a new email.
- **Download .eml** saves the email as a file most mail apps can open.
- **Next manager** moves on to the next Hiring manager's draft.

The draft has no recipient. Add the Hiring manager's address in your mail app.

### Candidate email

From the row menu of a stuck application, select **Draft email to candidate**. The wording fits the stuck reason: asking for a call time, nudging them to book an interview, checking in on an offer, or a general update.

Columns we didn't use from your file are never put in a candidate email.

### Change the wording

Go to **Email templates** to edit any draft. Select a placeholder, like {manager_name} or {job_title}, to put it where your cursor is. The preview uses names from your latest upload. Select **Save template** when you're done, or **Reset to default** to go back to the original wording.

## Change how the app works

**Settings** has 4 tabs.

### Managers and jobs

Use this when your export leaves Hiring manager empty. List each manager and their jobs. We fill in the manager for any row whose job belongs to exactly one manager.

### Stuck rules

Change how many days each status may last (1 to 365), its stuck reason and its next action. Select **Add rule** for a status we don't have, and **Save rules** to apply your changes. Results update straight away, for every upload.

Under each rule, **Also called** lists other words your exports use for that status, separated by commas. Words we learn from your uploads appear here too, and you can remove them. Each word can belong to one rule only.

### Column mapping

The column names we've saved for your export. Change them if your export starts using different names.

### Smart Upload

Download Smart Upload here if you skipped it at the start. Once it's installed, you can turn it off with **Use Smart Upload**, or select **Uninstall** to free the space. Uploads still work without it.

## Let your AI agent do it

If you use an AI agent such as Claude Code, Codex, Cursor, VS Code or GitHub Copilot CLI, it can work with Stuck Candidates for you.

1. Go to the **MCP** page.
2. Select **Connect** next to your agent. Restart the agent if we ask you to.
3. Ask your agent things like "Upload this week's export and draft the emails for Mike."

Your agent can upload exports, remove uploads, read who is stuck, draft emails and read your settings. It can't change your settings. When it adds an upload, a banner tells you, with **View it**.

The connection only works on your computer. Websites can't reach it.

## Your data

- Everything is stored in the `data/` folder of the app, on your computer.
- The app only connects to the internet to download Smart Upload, once, if you choose to.
- Removing an upload deletes its applications from your computer.
- Uninstalling Smart Upload deletes its files.

## If something doesn't work

| What you see | What to do |
|---|---|
| This file type isn't supported. | Choose a .csv or .xlsx file. |
| We couldn't find any rows in this file. | Check that it's the applicant export, then upload it again. |
| We couldn't read this file. | Open it in your spreadsheet app, save it again as .csv or .xlsx, then upload it again. |
| The download stopped, so nothing was installed. | Check your internet connection and select **Retry**. |
| Port 4321 is already in use. | Another program is using the app's address. Close it, or run the stop command, then start the app again. |
| An application is in the wrong group | Add the job under the right manager in **Settings > Managers and jobs**. |
| A status uses the wrong rule | Add the word to the right rule's **Also called** in **Settings > Stuck rules**. |
