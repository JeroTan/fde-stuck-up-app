# Stuck Candidates

Upload the weekly applicant export and see, for each hiring manager, which applications are stuck, why, for how many days, and what to do next. Each manager gets a prefilled email draft.

Runs only on your computer. Works on Windows, macOS and Linux.

## Run it

You need Node.js 24.15 or newer (`.nvmrc` pins it).

| Your computer | Run |
|---|---|
| macOS or Linux | `./start.sh` |
| Windows | double-click `start.cmd` (or run it in a terminal) |
| Any, if you prefer npm | `npm start` |

Each one installs on first run, builds, then serves http://127.0.0.1:4321. It's the only command you need after cloning.

If Node.js is missing or older than 24.15, `start.sh` explains what's needed. When Homebrew is installed it offers to install or upgrade Node.js for you and asks first; answer `y` to let it, or anything else to install Node.js yourself. The first run installs dependencies; later runs skip that step. If your Node.js is too old, it says so and stops.

For development: `npm run dev` (it also installs on first run). The app always uses port 4321. If something else holds that port, it stops and tells you.

Your data is stored in `data/` on this computer and is never committed.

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
