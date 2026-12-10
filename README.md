# Stuck Candidates

Upload the weekly applicant export and see, for each hiring manager, which applications are stuck, why, for how many days, and what to do next. Each manager gets a prefilled email draft.

Runs only on your computer. Works on Windows, macOS and Linux.

## Run it

You need Node.js 24.15 or newer (`.nvmrc` pins it).

| Your computer | Start | Stop |
|---|---|---|
| macOS or Linux | `./start.sh` | `./stop.sh` |
| Windows | double-click `start.cmd` (or run it in a terminal) | double-click `stop.cmd` |
| Any, if you prefer npm | `npm start` | `npm stop` |

Each start command installs on first run, builds, then serves http://127.0.0.1:4321. It's the only command you need after cloning.

To stop, press Ctrl+C in the terminal where the app is running, or run the stop command from any other terminal. The stop command only asks the copy you started to shut down, and it leaves other programs on port 4321 alone. A copy started with `npm run dev`, or before the stop command existed, can't be asked; the stop command tells you so, and `./stop.sh --force` (or `npm stop -- --force`) ends it once it has confirmed the copy is Stuck Candidates.

If Node.js is missing or older than 24.15, `start.sh` explains what's needed. When Homebrew is installed it offers to install or upgrade Node.js for you and asks first; answer `y` to let it, or anything else to install Node.js yourself. The first run installs dependencies; later runs skip that step. If your Node.js is too old, it says so and stops.

For development: `npm run dev` (it also installs on first run). The app always uses port 4321. If something else holds that port, it stops and tells you.

Your data is stored in `data/` on this computer and is never committed.

## How uploads are read

The app matches columns automatically by checking saved names, everyday names like `name`, `position` and `status date`, and what's in the cells. It can handle small typos.
It asks you to pick a column only if Candidate name, Job title or Status is still unclear, and remembers your choice.

The app matches status words too. "Offer Extended" follows the Offer Sent rule, and "Withdrawn" is never stuck. Words without a match use the default rule.
Add words under Settings > Stuck rules > Also called.

The app keeps the columns it doesn't use and shows them in each application's details.

Smart Upload is optional. It helps match unfamiliar column names and status words after a one-time download of about 1.7 GB from Hugging Face.
It runs on this computer without a network connection and uses about 2 GB of memory while an upload needs it.
You can turn it off or uninstall it in Settings > Smart Upload. The model files stay in `data/`, which Git ignores. Smart Upload is untested on Windows.

## Checks

```sh
npm run check      # types, import boundaries, tests
npm run test:e2e   # browser flow (Playwright; first run: npx playwright install chromium)
```

## Docs

- `docs/SPEC.md`: what the app does, flows, rules, test seams
- `GLOSSARY.md`: the words we use
- `docs/DESIGN.md`: tokens and components
- `docs/EXPERIENCE.md`: copy and layout for every screen
- `docs/adr/`: decisions worth remembering
