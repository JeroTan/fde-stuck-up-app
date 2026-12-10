# UI delivery gate

Cards, Email templates and Settings. Chromium runs used the reference CSV, with an as-of date of 30 Nov 2026, in Playwright's disposable database. The execution log below records each completed sequence of interactions and assertions.

## Hard gate

| Rule | Result | Evidence |
| --- | --- | --- |
| R-02 | Pass | A scan of added source and copy found no em dashes. |
| R-03 | Pass | The walkthrough checked document width after each interaction and checked all three screens, the open sheet and each Settings tab at 320 CSS pixels. |
| R-17 | Pass | Dana's card reports 12 stuck of 19 active from the sample results response. |
| R-18 | N/A | These screens contain no testimonials. |
| R-23 | Pass | The two new navigation destinations and initials visualization come directly from the brief. |
| R-24 | Pass | Both sidebar destinations have Astro routes, titles and hydrated content. The draft links to the editor. |
| R-25 | Pass | The project contrast checker measured 7.10:1 for muted ink on surface, 8.31:1 for white on accent and 11.86:1 for ink on the deepest red tint. |
| R-26 | Pass | The walkthrough exercised view switching, both row menu triggers, dialogs, clipboard, download, preview, edits, saves and resets. |
| R-27 | Pass | Held API responses exposed loading text. Simulated failures exposed retry buttons. Missing uploads exposed the documented empty copy. |
| R-28 | N/A | These are operational screens with no FAQ. |
| R-32 | Pass | ArrowRight selected Cards. Escape closed the sheet and restored focus to Dana. Show in manager's list focused the table group. Fields, tabs, menus and dialogs use native or Radix controls. |
| R-33 | Pass | Interaction handlers, views and styles ship in TypeScript, Astro and the application's CSS. |
| R-34 | N/A | The project specifies one light theme. |
| R-35 | Pass | See the recorded desktop and phone walkthrough below. |
| R-36 | Pass | Labels and instructions describe the current hiring task. The sample upload supplies all named candidates. |
| R-37 | Pass | The design read before implementation followed DESIGN.md, with ENERGY 1, RHYTHM 2 and MOTION 1. |
| R-38 | Pass | Candidate names, counts, dates and server-rendered email text come from an upload and saved settings. |
| R-39 | Pass | Named controls use the shell's visible focus ring. Buttons, selects, tabs and menu items have 44px minimum height. The sheet respects reduced motion. Landmarks and page titles come from AppShell. |
| R-40 | Pass | Rings reserve a square and specify 28px dots. The pages introduce no media downloads, third-party scripts or performance claims. |

## Purpose gate

| Rule | Result | Design decision |
| --- | --- | --- |
| R-01 | Pass | The inherited severity legend uses a gradient to show the continuous severity scale. |
| R-04 | Pass | Phosphor close, row menu and warning symbols carry actions or status. |
| R-06 | Pass | IBM Plex Sans matches the existing shell and supports readable tabular counts and dates. |
| R-07 | Pass | Initials appear only inside manager rings and represent applications. |
| R-08 | Pass | The legend arrow communicates increasing severity. |
| R-09 | Pass | Job chips expose removable assignments. Placeholder buttons insert their literal token. |
| R-10 | N/A | Surfaces are opaque. |
| R-12 | Pass | The sheet shadow marks an overlay. Cards use the menu shadow on hover. |
| R-13 | N/A | No glow effects. |
| R-14 | Pass | Equal card dimensions make managers comparable. Stuck count sets the order. |
| R-19 | Pass | The 200ms sheet entry preserves the spatial relationship to the selected manager. Reduced motion removes the animation. |
| R-22 | N/A | No stock illustrations. |

## Liveliness

| Item | Evidence |
| --- | --- |
| Dials | ENERGY 1, RHYTHM 2, MOTION 1 from DESIGN.md. |
| Execution | Quiet canvas, stronger data color, one sliding sheet. |
| Focal points | Highest stuck count first, selected template editor, active settings form. |
| Whitespace | Section spacing separates flagged applications from overdue bars, and separates editing from preview. |
| Accent | Deep blue marks primary actions and selection. |
| Motif | Severity links card initials to panel bars and the threshold notches in rule previews. |
| Design read | The existing corporate white shell and the weekly triage workflow determined the hierarchy before implementation. |

## Craftsmanship and quality

| Item | Result | Evidence |
| --- | --- | --- |
| C-1 | Pass | Card rank and bar length encode stuck count and relative overdue days. |
| C-2 | Pass | Assignment, draft, copy, download, save, reset and focus outcomes appear in the click-through. |
| C-3 | Pass | The three screens support manager review, reusable wording and shared settings. |
| C-4 | Pass | Narrow, desktop, empty, loading, failure and keyboard paths were exercised. |
| C-5 | Pass | The sample integration checks assert exact names and counts. |
| R-05 | Pass | Manager comparison uses a grid, templates use an editor and settings use forms. |
| R-11 | Pass | Controls and cards use their separate radius tokens. Candidate initials are circular. |
| R-15 | Pass | Actions include Draft summary, Save template and Add manager. |
| R-16 | Pass | User-facing language follows EXPERIENCE.md's hiring vocabulary. |
| R-20 | Pass | The rings, overdue bars and rule notches show hiring-specific counts and time limits. |
| R-21 | Pass | White canvas and deep-blue actions follow the project's light theme. |
| R-29 | Pass | The shell's neutral colors and action accent stay separate from urgency colors. |
| R-30 | Pass | The composition follows this application's reference data and workflow. |
| R-31 | Pass | Group sorting prioritizes workload, label placement supports editing and narrow reflow preserves reading order. |

## Click-through record

Each row records a completed Playwright step. The browser checked for document overflow after each primary workflow step. The state checks used a held response, an explicit failure and a retry against the local service.

| Starting width (CSS px) | Interaction or assertion | Result |
| ---: | --- | --- |
| 1280 | Change upload, switch views with ArrowRight, reload Cards | Passed |
| 1280 | Open manager card 1, expand/collapse On track and close the list | Passed |
| 1280 | Open manager card 2, expand/collapse On track and close the list | Passed |
| 1280 | Open manager card 3, expand/collapse On track and close the list | Passed |
| 1280 | Draft Dana's summary, copy subject/body, download .eml, next manager and close draft | Passed |
| 1280 | Open row actions, draft candidate email and dismiss with Escape | Passed |
| 1280 | Right-click Pia, copy details, then show and focus Dana's table group | Passed |
| 1280 | Select Manager summary, insert each available placeholder, save and reset | Passed |
| 1280 | Select Not called, insert each available placeholder, save and reset | Passed |
| 1280 | Select Not booked, insert each available placeholder, save and reset | Passed |
| 1280 | Select Offer not answered, insert each available placeholder, save and reset | Passed |
| 1280 | Select Idle, insert each available placeholder, save and reset | Passed |
| 1280 | Reject an unknown placeholder and preserve the saved preview | Passed |
| 1280 | Assign Electrician through Add to…, remove it, add it by title and remove again | Passed |
| 1280 | Add a named manager | Passed |
| 1280 | Edit threshold, validate range, add rule and validate duplicate status | Passed |
| 1280 | Edit rule status, reason and next action, never-stuck list and default rule, then save | Passed |
| 1280 | Remove a rule, keep changes at reset prompt, then confirm reset | Passed |
| 1280 | Open Column mapping, operate all seven header pickers and save | Passed |
| 1280 | Follow the main navigation to Cards and the draft's Email templates link, dismiss reset with its close button | Passed |
| 1280 | Check 1/2/3 grid tracks at the boundaries and instant sheet entry with reduced motion | Passed |
| 1280 | Check 320px document width on Cards, open sheet, Templates and each Settings tab | Passed |
| 375 | Change upload, switch views with ArrowRight, reload Cards | Passed |
| 375 | Open manager card 1, expand/collapse On track and close the list | Passed |
| 375 | Open manager card 2, expand/collapse On track and close the list | Passed |
| 375 | Open manager card 3, expand/collapse On track and close the list | Passed |
| 375 | Draft Dana's summary, copy subject/body, download .eml, next manager and close draft | Passed |
| 375 | Open row actions, draft candidate email and dismiss with Escape | Passed |
| 375 | Right-click Pia, copy details, then show and focus Dana's table group | Passed |
| 375 | Select Manager summary, insert each available placeholder, save and reset | Passed |
| 375 | Select Not called, insert each available placeholder, save and reset | Passed |
| 375 | Select Not booked, insert each available placeholder, save and reset | Passed |
| 375 | Select Offer not answered, insert each available placeholder, save and reset | Passed |
| 375 | Select Idle, insert each available placeholder, save and reset | Passed |
| 375 | Reject an unknown placeholder and preserve the saved preview | Passed |
| 375 | Assign Electrician through Add to…, remove it, add it by title and remove again | Passed |
| 375 | Add a named manager | Passed |
| 375 | Edit threshold, validate range, add rule and validate duplicate status | Passed |
| 375 | Edit rule status, reason and next action, never-stuck list and default rule, then save | Passed |
| 375 | Remove a rule, keep changes at reset prompt, then confirm reset | Passed |
| 375 | Open Column mapping, operate all seven header pickers and save | Passed |
| 375 | Follow the main navigation to Cards and the draft's Email templates link, dismiss reset with its close button | Passed |
| 375 | Check 1/2/3 grid tracks at the boundaries and instant sheet entry with reduced motion | Passed |
| 375 | Check 320px document width on Cards, open sheet, Templates and each Settings tab | Passed |
| 1280 | Empty Results offers Go to Upload | Passed |
| 1280 | Templates and Managers without an upload | Passed |
| 1280 | /templates loading, simulated service problem and successful retry | Passed |
| 1280 | /settings loading, simulated service problem and successful retry | Passed |
| 1280 | /results?view=cards loading, simulated service problem and successful retry | Passed |
| 1280 | Preview service problem and successful retry | Passed |
| 375 | Empty Results offers Go to Upload | Passed |
| 375 | Templates and Managers without an upload | Passed |
| 375 | /templates loading, simulated service problem and successful retry | Passed |
| 375 | /settings loading, simulated service problem and successful retry | Passed |
| 375 | /results?view=cards loading, simulated service problem and successful retry | Passed |
| 375 | Preview service problem and successful retry | Passed |

## Integration checks

- Astro checked 61 files with 0 errors, 0 warnings and 14 deprecation hints. The production build completed.
- Dependency Cruiser found no violations across 63 modules and 156 dependencies.
- Vitest passed all 23 tests. Playwright passed all 5 browser tests in 20.4 seconds.
- The read-only `getUploadJobs(uploadId)` service and `GET /api/uploads/[id]/jobs` route return sorted `UploadJob` entries. Each contains the job title, original manager names and whether any row omitted its manager. The service test verifies that assigning Electrician to Dana preserves the missing-owner information in the upload and that Plumber still lists Mike Torres.
