import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useRef, useState } from "react";
import type { UploadSummary } from "@/packages/core/types";
import { api, ApiProblem } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";

export function AsOfDate({
  upload,
  onChanged,
  showHelp = false,
}: {
  upload: UploadSummary;
  onChanged: (upload: UploadSummary) => void;
  showHelp?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(upload.asOfDate);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  function closeEditor() {
    setEditing(false);
    setProblem(null);
    requestAnimationFrame(() => trigger.current?.focus());
  }
  return (
    <div className="space-y-2">
      {editing ? (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            try {
              onChanged(await api.setAsOfDate(upload.id, value));
              closeEditor();
            } catch (err) {
              setProblem(err instanceof ApiProblem ? err.message : "We couldn't save that date. Try again.");
            } finally {
              setSaving(false);
            }
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="as-of" className="text-label font-medium">
              As-of date
            </Label>
            <Input
              autoFocus
              id="as-of"
              type="date"
              disabled={saving}
              required
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={saving} variant="secondary">
            Save date
          </Button>
          <Button disabled={saving} variant="quiet" onClick={closeEditor}>
            Cancel
          </Button>
        </form>
      ) : (
        <p className="flex flex-wrap items-center gap-3">
          <span>
            {showHelp ? "As of" : "as of"}{" "}
            <span className="font-semibold">{formatDate(upload.asOfDate)}</span>
          </span>
          <Button
            ref={trigger}
            variant="quiet"
            onClick={() => {
              setValue(upload.asOfDate);
              setProblem(null);
              setEditing(true);
            }}
          >
            Change date
          </Button>
        </p>
      )}
      {showHelp && <p className="text-label text-ink-muted">Days stuck are counted up to this date.</p>}
      {problem ? (
        <p role="alert" className="text-label text-sev-3">
          {problem}
        </p>
      ) : null}
    </div>
  );
}
