# Stuck Candidates

A local tool that reads a weekly export of job applications and works out which ones are stuck, for whom, why, and what to do next.

## People

**Office Manager**:
The person who uploads the weekly export and sends each **Hiring Manager** their list.
_Avoid_: User, admin, recruiter

**Hiring Manager**:
The person responsible for an **Application** and the recipient of a **Manager summary**. A **Job** can have more than one.
_Avoid_: Manager (alone), owner, recruiter

**Candidate**:
A person who applied. Rows are linked to the same Candidate by email address, or by name when the export has no email. One Candidate can have many **Applications**.
_Avoid_: Applicant, person, user

## Applications

**Job**:
The role an **Application** is for, named by its job title in the export.
_Avoid_: Position, role, opening

**Application**:
One row of the export: one **Candidate** applying to one **Job**, with a **Status**, a status date and a **Hiring Manager**. Stuckness belongs to the Application, not the Candidate.
_Avoid_: Candidate (when you mean the application), record, entry

**Re-application**:
A later **Application** by the same **Candidate** for the same **Job**. It's a separate Application, not a status change on the earlier one.
_Avoid_: Duplicate, update

**Duplicate row**:
A row identical in every field to an earlier row in the same **Upload**. It's dropped and counted.
_Avoid_: Re-application

**Status**:
The pipeline step an **Application** is in, as named in the export (for example, "Interview Requested").
_Avoid_: Stage, state, phase

**Final status**:
A **Status** that can never be stuck: Rejected, Hired, or any **Alias** marked final.
_Avoid_: Closed, terminal

## Uploads

**Upload**:
One export file brought into the app, with its own **As-of date**. Every Upload is kept until removed.
_Avoid_: Import, export (the export is what the hiring platform produces; the Upload is what arrives here), batch

**As-of date**:
The date an **Upload** is judged against. It defaults to the day of the Upload.
_Avoid_: Today, report date, run date

**Column mapping**:
The saved match between the export's column headers and the fields the app reads.
_Avoid_: Schema, template

**Alias**:
A word an export uses for one of the fields the app reads or for a **Status** a **Stuck rule** names. It points to that field or Status and never renames it.
_Avoid_: Synonym, variant, mask, classification

**Extra details**:
The columns of an **Application**'s row that match no field the app reads. They're kept with the Application, not used to judge it.
_Avoid_: Unused columns, metadata

**Smart Upload**:
The optional download that settles headers and status words the fixed **Aliases** can't. It runs on this computer only.
_Avoid_: AI mode, Laya

## Stuckness

**Stuck rule**:
A row in the rules table that says how many days a **Status** may last before an **Application** is stuck, with the **Stuck reason** and **Next action** that follow. A default rule covers any Status no other rule names.
_Avoid_: Condition, threshold rule, SLA

**Threshold**:
The number of days a **Stuck rule** allows. An Application is stuck only when **Days stuck** is greater than its Threshold.
_Avoid_: Limit, deadline

**Days stuck**:
Calendar days from an **Application**'s status date to the **As-of date**.
_Avoid_: Age, idle days

**Days overdue**:
**Days stuck** minus the **Threshold**. It's how stuck lists are ranked.
_Avoid_: Score, stuck score, priority

**Stuck reason**:
Why an **Application** is stuck: Not called, Not booked, Offer not answered, or Idle.
_Avoid_: Cause, category, issue

**Not called**:
The **Stuck reason** for an Application in Assessment Completed past its **Threshold**.

**Not booked**:
The **Stuck reason** for an Application in Interview Requested past its **Threshold**.

**Offer not answered**:
The **Stuck reason** for an Application in Offer Sent past its **Threshold**.

**Idle**:
The **Stuck reason** for an Application in any other non-final **Status** past its **Threshold**.
_Avoid_: Inactive, stale

**Next action**:
The suggested step that would move a stuck **Application** forward, set by its **Stuck rule**.
_Avoid_: Recommendation, task, to-do

**Action needed**:
An **Application** the app can't judge because of a flag: Missing date, Unreadable date or Date in the future. It's listed first, never ranked by days.
_Avoid_: Error, invalid row

**No hiring manager**:
The group for **Applications** that have no **Hiring Manager** on the row and can't be assigned to exactly one from settings. The **Office Manager** handles this group.
_Avoid_: Unassigned, NO manager, orphan

**Severity**:
How close to stuck, or how far past stuck, an **Application** is, shown as a color from green through amber to red.
_Avoid_: Heat, risk, health

## Emails

**Manager summary**:
One email draft per **Hiring Manager** listing their stuck and **Action needed** Applications.
_Avoid_: Digest, report, list email

**Candidate email**:
An email draft to one **Candidate** about one stuck **Application**, written for its **Stuck reason**.
_Avoid_: Reminder, nudge, follow-up
