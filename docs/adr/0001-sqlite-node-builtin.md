# SQLite through Node's built-in `node:sqlite`

Stuck Candidates keeps every Upload, settings and templates in one SQLite file in a gitignored data folder, opened with Node's built-in `node:sqlite`. The database is created and migrated automatically when the app starts. A database is more than one person writing once a week strictly needs, but it keeps upload history queryable and stays safe if the MCP server ever moves into its own process. Using the built-in module means there are no native binaries to compile, so the same clone runs on Windows, macOS and Linux. That is why the project requires Node 24.15 or newer: it's the first LTS line where `node:sqlite` is a release candidate and no longer prints an experimental warning.

## Considered Options

- **Two JSON files** (settings and latest upload): the simplest option, and safe while MCP runs in the same process. Rejected by the user in favor of a real database, as long as setup stays automatic.
- **`better-sqlite3`**: a mature library, but it ships native binaries that can break when the Node version changes on another machine.

## Consequences

- All SQL lives behind one storage module, so swapping the engine later is a single-module change.
- Results are never stored. They're calculated on read from the current settings, so there are no migrations for derived data.
