import { useState } from "react";
import { XIcon } from "@phosphor-icons/react";
import { Sheet, SheetTitle, SheetContent, SheetClose } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import type { StuckResult } from "@/packages/core/types";
import { formatDate } from "@/lib/format";

export function ApplicationDetails({ row, close }: { row: StuckResult; close: () => void }) {
  const [opener] = useState(() => document.activeElement);
  const fields = [
    ["Email", row.email],
    ["Job title", row.jobTitle],
    ["Hiring manager", row.manager],
    ["Status", row.statusRead ? `${row.status}, read as ${row.statusRead}` : row.status],
    ["Status date", row.statusDate ? formatDate(row.statusDate) : row.rawStatusDate],
    ["Days stuck", row.daysStuck],
    ["Days overdue", row.daysOverdue],
    ["Stuck reason", row.reason],
    ["Next action", row.nextAction],
    ["Notes and flags", [row.note, ...row.flags].filter(Boolean).join(" · ")],
  ];
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <SheetContent
        onCloseAutoFocus={(event) => {
          if (opener instanceof HTMLElement || opener instanceof SVGElement) {
            event.preventDefault();
            opener.focus();
          }
        }}
        showCloseButton={false}
        aria-describedby={undefined}
        className="w-full overflow-y-auto break-words p-5 sm:max-w-md"
      >
        <div className="flex items-center justify-between gap-3">
          <SheetTitle className="text-page">{row.candidateName}</SheetTitle>
          <SheetClose asChild>
            <Button variant="quiet" size="icon" aria-label="Close details">
              <XIcon />
            </Button>
          </SheetClose>
        </div>
        <dl className="divide-y divide-line">
          {fields.map(([label, value]) => (
            <div key={label} className="grid grid-cols-[2fr_3fr] gap-3 py-2">
              <dt className="text-ink-muted">{label}</dt>
              <dd className="min-w-0">{value === 0 ? 0 : value || "—"}</dd>
            </div>
          ))}
        </dl>
        <section>
          <h3 className="mb-2 text-section font-semibold">Other columns from your file</h3>
          {Object.keys(row.extra).length ? (
            Object.entries(row.extra).map(([header, value]) => (
              <p key={header} className="whitespace-pre-wrap">
                {header}: {value}
              </p>
            ))
          ) : (
            <p>Your file had no other columns.</p>
          )}
        </section>
      </SheetContent>
    </Sheet>
  );
}
