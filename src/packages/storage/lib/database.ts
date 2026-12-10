import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { findPackageJSON } from "node:module";
import { randomUUID } from "node:crypto";
import { defaults } from "../../core";
import type { Application, MatchReport, Settings, UploadRecord } from "../../core/types";

export function openDatabase(
  dataDir = process.env.STUCK_DATA_DIR ||
    join(dirname(findPackageJSON(import.meta.url)!), "data"),
) {
  mkdirSync(dataDir, { recursive: true });
  const db = new DatabaseSync(join(dataDir, "stuck-candidates.sqlite"));
  function transaction<T>(action: () => T): T {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = action();
      db.exec("COMMIT");
      return result;
    } catch (cause) {
      db.exec("ROLLBACK");
      throw cause;
    }
  }
  try {
    db.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000");
    transaction(() => {
      db.exec(
        "CREATE TABLE IF NOT EXISTS meta(schema_version INTEGER NOT NULL,last_changed_at TEXT NOT NULL)",
      );
      const version = db
        .prepare("SELECT schema_version FROM meta")
        .get()?.schema_version;
      if (version === 2) return;
      if (version === 1) {
        db.exec(`ALTER TABLE applications ADD COLUMN extra TEXT NOT NULL DEFAULT '{}';
                 ALTER TABLE uploads ADD COLUMN match_report TEXT;
                 UPDATE meta SET schema_version=2;`);
        return;
      }
      if (version !== undefined)
        throw new Error(
          "This database uses a newer format. Open it with the latest Stuck Candidates.",
        );
      db.exec(`
        CREATE TABLE uploads(id TEXT PRIMARY KEY, file_name TEXT NOT NULL, uploaded_at TEXT NOT NULL, as_of_date TEXT NOT NULL, date_format TEXT, rows_read INTEGER NOT NULL, duplicates_dropped INTEGER NOT NULL, match_report TEXT);
        CREATE TABLE candidates(id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT);
        CREATE UNIQUE INDEX candidate_email ON candidates(email COLLATE NOCASE) WHERE email IS NOT NULL;
        CREATE TABLE applications(id TEXT PRIMARY KEY, upload_id TEXT NOT NULL REFERENCES uploads(id) ON DELETE CASCADE,
          candidate_id TEXT NOT NULL REFERENCES candidates(id), row_number INTEGER NOT NULL, job_title TEXT NOT NULL,
          hiring_manager_raw TEXT NOT NULL, status_raw TEXT NOT NULL, status_date_raw TEXT NOT NULL, status_date TEXT, assessment_score REAL, extra TEXT NOT NULL DEFAULT '{}');
        CREATE INDEX applications_upload ON applications(upload_id);
        CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
        INSERT INTO meta VALUES(2,'1970-01-01T00:00:00.000Z');
      `);
    });
  } catch (cause) {
    db.close();
    throw cause;
  }
  const uploadSelect =
    "SELECT id,file_name AS fileName,uploaded_at AS uploadedAt,as_of_date AS asOfDate,date_format AS dateFormat,rows_read AS rowsRead,duplicates_dropped AS duplicatesDropped FROM uploads";
  function getSettings(): Settings {
    const settings = structuredClone(defaults);
    for (const row of db.prepare("SELECT key,value FROM settings").all()) {
      const value = JSON.parse(String(row.value));
      if (row.key === "column_mapping") settings.columnMapping = value;
      if (row.key === "stuck_rules") Object.assign(settings, value);
      if (row.key === "managers" || row.key === "templates")
        settings[row.key] = value;
    }
    return settings;
  }
  function storeSetting(key: string, value: unknown) {
    db.prepare("INSERT OR REPLACE INTO settings VALUES(?,?)").run(
      key,
      JSON.stringify(value),
    );
  }
  return {
    dataDir,
    getSmartUploadPreferences(): { on: boolean; offerHidden: boolean } {
      const row = db.prepare("SELECT value FROM settings WHERE key='smart_upload'").get();
      return row ? JSON.parse(String(row.value)) : { on: true, offerHidden: false };
    },
    saveSmartUploadPreferences(value: { on: boolean; offerHidden: boolean }) {
      storeSetting("smart_upload", value);
    },
    close: () => db.close(),
    getSettings,
    lastChangedAt: () =>
      String(
        db.prepare("SELECT last_changed_at FROM meta").get()!.last_changed_at,
      ),
    write<T>(now: Date, action: () => T) {
      return transaction(() => {
        const result = action();
        const previous = Date.parse(
          String(
            db.prepare("SELECT last_changed_at FROM meta").get()!
              .last_changed_at,
          ),
        );
        db.prepare("UPDATE meta SET last_changed_at=?").run(
          new Date(Math.max(previous + 1, now.getTime())).toISOString(),
        );
        return result;
      });
    },
    saveSettings(s: Settings) {
      storeSetting("column_mapping", s.columnMapping);
      storeSetting("managers", s.managers);
      storeSetting("stuck_rules", {
        stuckRules: s.stuckRules,
        defaultRule: s.defaultRule,
        neverStuck: s.neverStuck,
        neverStuckAlsoCalled: s.neverStuckAlsoCalled,
      });
      storeSetting("templates", s.templates);
    },
    setAsOfDate(id: string, date: string) {
      db.prepare("UPDATE uploads SET as_of_date=? WHERE id=?").run(date, id);
    },
    remove(uploadId?: string) {
      const change =
        uploadId === undefined
          ? db.prepare("DELETE FROM uploads").run()
          : db.prepare("DELETE FROM uploads WHERE id=?").run(uploadId);
      db.exec(
        "DELETE FROM candidates WHERE id NOT IN (SELECT candidate_id FROM applications)",
      );
      return Number(change.changes);
    },
    list: () =>
      db
        .prepare(uploadSelect + " ORDER BY uploaded_at DESC,rowid DESC")
        .all() as unknown as UploadRecord[],
    find: (id: string) =>
      db.prepare(uploadSelect + " WHERE id=?").get(id) as unknown as
        UploadRecord | undefined,
    matchReport(id: string): MatchReport | null {
      const value = db.prepare("SELECT match_report FROM uploads WHERE id=?").get(id)?.match_report;
      return value ? JSON.parse(String(value)) : null;
    },
    applications: (id: string) =>
      db
        .prepare(
          `SELECT a.id AS applicationId,c.id AS candidateId,c.name AS candidateName,coalesce(c.email,'') AS email,
      row_number AS rowNumber,job_title AS jobTitle,hiring_manager_raw AS hiringManager,status_raw AS status,status_date_raw AS rawStatusDate,
      extra,status_date AS statusDate,assessment_score AS assessmentScore FROM applications a JOIN candidates c ON c.id=a.candidate_id WHERE upload_id=? ORDER BY row_number`,
        )
        .all(id).map(row => ({...row, extra: JSON.parse(String(row.extra))})) as unknown as Application[],
    insert(u: UploadRecord, apps: Omit<Application, "applicationId">[], report: MatchReport) {
      db.prepare("INSERT INTO uploads VALUES(?,?,?,?,?,?,?,?)").run(
        u.id,
        u.fileName,
        u.uploadedAt,
        u.asOfDate,
        u.dateFormat,
        u.rowsRead,
        u.duplicatesDropped,
        JSON.stringify(report),
      );
      const candidate = db.prepare(
        "INSERT INTO candidates VALUES(?,?,?) ON CONFLICT(id) DO NOTHING",
      );
      const application = db.prepare(
        "INSERT INTO applications VALUES(?,?,?,?,?,?,?,?,?,?,?)",
      );
      for (const a of apps) {
        candidate.run(a.candidateId, a.candidateName, a.email || null);
        application.run(
          randomUUID(),
          u.id,
          a.candidateId,
          a.rowNumber,
          a.jobTitle,
          a.hiringManager,
          a.status,
          a.rawStatusDate,
          a.statusDate,
          a.assessmentScore,
          JSON.stringify(a.extra),
        );
      }
    },
  };
}
