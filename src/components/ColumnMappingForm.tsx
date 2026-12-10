import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useState } from "react";
import type { ColumnMapping, Field } from "@/packages/core/types";
import { matchColumns } from "@/packages/core/columnMapping";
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

export function ColumnMappingForm({
  headers,
  missing,
  initial,
  onSave,
  onCancel,
  title = "Match your columns",
  intro = "We matched the rest of your columns. Pick the column for the field below. We'll remember your choice.",
}: {
  headers: string[];
  missing?: Field[];
  initial?: ColumnMapping;
  onSave: (m: ColumnMapping) => void;
  onCancel?: () => void;
  title?: string;
  intro?: string;
}) {
  const fields = missing ?? Object.keys(FIELD_LABELS) as Field[];
  const [values, setValues] = useState((): ColumnMapping => missing ? {} : matchColumns(headers, {saved: initial}).mapping);
  const [touched, setTouched] = useState(false);
  const empty = (missing ?? REQUIRED).filter((f) => !values[f]);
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
        {missing?.length ? <p role="status" className="mb-3">We couldn't tell which column holds {new Intl.ListFormat("en").format(missing.map((f) => FIELD_LABELS[f]))}. Pick it to continue.</p> : null}
        <h2 className="text-section font-semibold">{title}</h2>
        <p className="mt-1 text-ink-muted">{intro}</p>
      </div>
      <div className="grid gap-4 min-[640px]:grid-cols-2">
        {fields.map((f) => {
          const id = `map-${f}`;
          const showProblem = touched && REQUIRED.includes(f) && !values[f];
          return (
            <div key={f} className="flex flex-col gap-1.5">
              <Label htmlFor={id} className="text-label font-medium">
                {FIELD_LABELS[f]}
                {!missing && REQUIRED.includes(f) ? " (required)" : ""}
              </Label>
              <NativeSelect
                id={id}
                value={values[f] ?? ""}
                aria-invalid={showProblem || undefined}
                aria-describedby={showProblem ? `${id}-msg` : undefined}
                onChange={(e) => setValues((v) => ({ ...v, [f]: e.target.value }))}
              >
                <NativeSelectOption value="">Not in this file</NativeSelectOption>
                {headers.map((h) => (
                  <NativeSelectOption key={h} value={h}>
                    {h}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              {showProblem ? (
                <p id={`${id}-msg`} className="text-label text-sev-3">
                  Choose the column for {FIELD_LABELS[f]}.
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

