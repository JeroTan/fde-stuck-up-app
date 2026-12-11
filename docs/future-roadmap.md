# Future roadmap

Where Stuck Candidates goes after 0.1.1. The phases are in the order we plan to build them, and each one builds on the one before it. None of them has a date.

| Phase | What it adds | Status |
|---|---|---|
| 1 | Connect your AI agent (MCP) | Shipped |
| 2 | Use it from your phone | Next |
| 3 | Patterns in your data | Later |
| 4 | Less work each week | Later |
| 5 | Look after candidate data | Later |
| 6 | An API and MCP for other companies | Later |
| 7 | HR management | Later |

Smaller changes that can ship at any time are [at the end](#smaller-improvements).

## Phase 1: Connect your AI agent (MCP)

**Status:** Shipped

> You can ask your own AI agent to collect this week's export and draft the emails, without opening the app yourself.

- **L1: MCP page**
  - L2: One **Connect** button for each agent found on this computer: Claude Code, Codex, Cursor, VS Code and GitHub Copilot CLI. Claude Desktop gets a snippet to copy.
  - L2: Advanced options connect a single project folder instead of every project.
- **L1: Tools**
  - L2: Upload an export, delete uploads, read the stuck candidates, compose emails and read settings.
  - L2: Agents can't change settings.
- **L1: Stays on this computer**
  - L2: The MCP server answers only on this computer and refuses requests from websites.

## Phase 2: Use it from your phone

**Status:** Next

> Check who's stuck between meetings, not only at your desk.

- **L1: Pages that work by touch**
  - L2: Pages already reflow to phone width. Go through every page by touch, including Bubbles, the details panel and the Results toolbar.
- **L1: Open it on your phone**
  - L2: Today the app only answers on this computer. Add an **Open on my phone** option in Settings that serves the app on your Wi-Fi, off by default.
  - L2: The app has no sign-in, so the phone pairs once with a code shown on the computer.
- **L1: Add to home screen**
  - L2: Let the phone install the app like any other, with its own icon.

**Decision needed:** this is the first time anything other than your computer can reach candidate data. Decide how pairing works and how long a phone stays paired before building it.

## Phase 3: Patterns in your data

**Status:** Later

> Results answer "who is stuck this week". This phase answers "what keeps getting stuck, and where".

- **L1: What happens most**
  - L2: Which Stuck reasons come up most: Not called, Not booked, Offer not answered or Idle.
  - L2: Which Statuses and Job titles collect the most stuck applications.
- **L1: Who it happens with**
  - L2: Which Hiring managers have the most stuck applications, and for how many days on average.
- **L1: Week over week**
  - L2: The app already keeps every upload. Compare them: is a manager's list growing or shrinking, and which applications were stuck 2 weeks in a row.
  - L2: How many days applications usually spend in each Status.
- **L1: Ask your agent**
  - L2: The same numbers through MCP, so you can ask "Who had the most stuck candidates this month?"

## Phase 4: Less work each week

**Status:** Later

> Today the week starts with downloading an export, uploading it and sending each email by hand. This phase cuts those steps.

- **L1: Connect to the hiring platform**
  - L2: Pull the applications directly instead of downloading a CSV every week. The upload stays for teams whose platform can't connect.
- **L1: Weekly reminder**
  - L2: On the day you usually upload, the app reminds you to bring in the new data. If your agent is connected, it can collect the data itself.
- **L1: Send emails from the app**
  - L2: Today the app writes drafts and you send them. Send them from the app, or schedule a weekly summary to each Hiring manager.
  - L2: You still review each email before it goes out.

**Decision needed:** sending email means storing manager email addresses and connecting an email account, which the app avoids today.

## Phase 5: Look after candidate data

**Status:** Later

> Candidate data is personal data. Before the app reaches more people, it needs to keep that data only as long as it's useful and remove it when someone asks.

- **L1: Keep uploads only as long as needed**
  - L2: Delete uploads older than a number of weeks you choose.
- **L1: Remove one candidate**
  - L2: Remove a Candidate from every upload at once, for when someone asks to have their data removed.
- **L1: Backup and restore**
  - L2: Save the `data/` folder to one file, and bring it back on this or another computer.

## Phase 6: An API and MCP for other companies

**Status:** Later

> Today it's one Office Manager's tool on one computer. This phase turns it into a service other companies connect their own systems and agents to.

- **L1: Hosted service**
  - L2: Accounts and sign-in, with each company's data kept apart from every other company's.
- **L1: API and MCP for clients**
  - L2: A public HTTP API and a hosted MCP server, using the same rules as the app.
  - L2: A key for each client, with usage limits.
- **L1: Docs and versions**
  - L2: Reference docs, and versioned endpoints so a client's integration keeps working when we change things.

**Decision needed:** this ends "Runs only on your computer" and needs hosting, which the app avoids today. It needs its own spec covering hosting, security review and the data privacy rules in each client's country.

## Phase 7: HR management

**Status:** Later

> Follow people past the hiring decision.

- **L1: After Hired**
  - L2: Start dates and an onboarding checklist for each new hire.
- **L1: Interviews**
  - L2: Book interviews with the Hiring manager's calendar instead of by email back and forth.
- **L1: Headcount**
  - L2: Open roles for each team, and how many are filled.

Further phases follow the same pattern: each one gets a spec before anyone builds it.

## Smaller improvements

These can ship between phases. Most of them are listed as out of scope in [SPEC.md](SPEC.md) today.

- **Working days:** count days stuck in working days, skipping weekends and holidays.
- **More file shapes:** .xlsx files with several sheets, headers in languages other than English, and first and last name in separate columns.
