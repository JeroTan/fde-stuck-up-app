import { useState } from "react";
import type { ColumnMapping, Field } from "@/packages/core/types";
import { Button } from "@/components/ui/button";

export const FIELD_LABELS: Record<Field, string> = {
  candidateName: "Candidate name",
  email: "Email",
  jobTitle: "Job title",
  hiringManager: "Hiring manager",
  status: "Status",
  statusDate: "Status date",
  assessmentScore: "Assessment score",
};
const REQUIRED: Field[] = ["candidateName", "jobTitle", "status"];

function guess(header: string[], field: Field): string {
  const label = FIELD_LABELS[field].toLowerCase().replace(/\s/g, "");
  return header.find((h) => h.toLowerCase().replace(/\s/g, "") === label) ?? "";
}

export function ColumnMappingForm({
  headers,
  missing,
  initial,
  onSave,
  onCancel,
  title = "Match your columns",
  intro = "Your file's headers don't match what we expect. Pick the column that holds each field. We'll remember your choices.",
}: {
  headers: string[];
  missing?: Field[];
  initial?: ColumnMapping;
  onSave: (m: ColumnMapping) => void;
  onCancel?: () => void;
  title?: string;
  intro?: string;
}) {
  const fields = Object.keys(FIELD_LABELS) as Field[];
  const [values, setValues] = useState<ColumnMapping>(() =>
    Object.fromEntries(fields.map((f) => [f, initial?.[f] ?? (missing?.includes(f) ? "" : guess(headers, f))])),
  );
  const [touched, setTouched] = useState(false);
  const empty = REQUIRED.filter((f) => !values[f]);
  return (
    <form
      className="max-w-2xl space-y-5 rounded-card border border-line p-5"
      onSubmit={(e) => {
        e.preventDefault();
        setTouched(true);
        if (empty.length === 0) onSave(Object.fromEntries(Object.entries(values).filter(([, v]) => v)) as ColumnMapping);
      }}
    >
      <div>
        <h2 className="text-section font-semibold">{title}</h2>
        <p className="mt-1 text-ink-muted">{intro}</p>
      </div>
      <div className="grid gap-4 min-[640px]:grid-cols-2">
        {fields.map((f) => {
          const id = `map-${f}`;
          const showProblem = touched && REQUIRED.includes(f) && !values[f];
          return (
            <div key={f} className="flex flex-col gap-1.5">
              <label htmlFor={id} className="text-label font-medium">
                {FIELD_LABELS[f]}
                {REQUIRED.includes(f) ? " (required)" : ""}
              </label>
              <select
                id={id}
                value={values[f] ?? ""}
                aria-invalid={showProblem || undefined}
                aria-describedby={showProblem ? `${id}-msg` : undefined}
                onChange={(e) => setValues((v) => ({ ...v, [f]: e.target.value }))}
                className="min-h-11 rounded-control border border-edge bg-canvas px-3 aria-[invalid=true]:border-sev-3"
              >
                <option value="">Not in this file</option>
                {headers.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              {showProblem ? (
                <p id={`${id}-msg`} className="text-label text-sev-3">
                  Choose the column for {FIELD_LABELS[f].toLowerCase()}.
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" type="submit">
          Save and continue
        </Button>
        {onCancel ? (
          <Button variant="quiet" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}

