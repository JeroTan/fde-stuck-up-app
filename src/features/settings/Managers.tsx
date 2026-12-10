import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { NativeSelectOption } from "@/components/ui/native-select";
import { useState } from "react";
import { DropdownMenu } from "radix-ui";
import { XIcon as X } from "@phosphor-icons/react";
import type { ManagerJobs, UploadJob } from "@/packages/core/types";
import { Button } from "@/components/ui/button";

const fold = (s: string) => s.trim().toLowerCase();
export function Managers({
  saved,
  uploadJobs,
  onSave,
}: {
  saved: ManagerJobs[];
  uploadJobs: UploadJob[];
  onSave: (m: ManagerJobs[]) => Promise<boolean>;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [jobs, setJobs] = useState<Record<string, string>>({});
  const managers = [...saved];
  const names = new Set(uploadJobs.flatMap((job) => job.managersInRows));
  for (const name of names) {
    if (!managers.some((m) => fold(m.manager) === fold(name))) {
      managers.push({
        manager: name,
        jobs: uploadJobs.filter((job) => job.managersInRows.includes(name)).map((job) => job.jobTitle),
      });
    }
  }
  managers.sort((a, b) => a.manager.localeCompare(b.manager));
  const unassigned = uploadJobs.filter((job) => job.hasRowsWithoutManager).map((job) => job.jobTitle);
  const known = uploadJobs.map((job) => job.jobTitle);
  const modify = (manager: string, fn: (j: string[]) => string[]) =>
    onSave(managers.map((m) => (m.manager === manager ? { ...m, jobs: fn(m.jobs) } : m)));
  const addJob = (manager: string, job: string) =>
    modify(manager, (list) => (list.some((j) => fold(j) === fold(job)) ? list : [...list, job.trim()]));
  return (
    <div className="space-y-5">
      <p className="max-w-prose text-ink-muted">
        We use this only when a row has no hiring manager. If a job is listed under one manager, we fill it in. If it's
        under more than one, or none, it goes to No hiring manager.
      </p>
      {!managers.length && <p>No managers yet. Upload an export and we'll list the managers we find.</p>}
      <datalist id="known-jobs">
        {known.map((job) => (
          <NativeSelectOption key={job} value={job} />
        ))}
      </datalist>
      {managers.map((m) => (
        <section key={m.manager} aria-label={m.manager} className="space-y-2 border-b border-line pb-4">
          <h2 className="text-section font-semibold">{m.manager}</h2>
          <ul className="flex flex-wrap gap-2">
            {m.jobs.map((job) => (
              <li key={job} className="flex max-w-full items-center rounded-control bg-surface pl-3">
                <span className="break-all">{job}</span>
                <Button
                  size="icon"
                  variant="quiet"
                  aria-label={`Remove ${job} from ${m.manager}`}
                  onClick={() => modify(m.manager, (list) => list.filter((j) => j !== job))}
                >
                  <X aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await addJob(m.manager, jobs[m.manager])) setJobs((prev) => ({ ...prev, [m.manager]: "" }));
            }}
          >
            <Label className="grid max-w-full gap-1 text-label">
              Job title
              <Input
                list="known-jobs"
                value={jobs[m.manager] ?? ""}
                onChange={(e) => setJobs({ ...jobs, [m.manager]: e.target.value })}
              />
            </Label>
            <Button
              type="submit"
              disabled={!jobs[m.manager]?.trim() || m.jobs.some((job) => fold(job) === fold(jobs[m.manager] ?? ""))}
            >
              Add job
            </Button>
          </form>
        </section>
      ))}
      <section>
        <h2 className="text-section font-semibold">Jobs with no hiring manager</h2>
        {unassigned.length ? (
          <ul className="mt-2 flex flex-wrap gap-2">
            {unassigned.map((job) => (
              <li key={job} className="flex flex-wrap items-center rounded-control bg-surface pl-3">
                {job}
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <Button variant="quiet" disabled={!managers.length} aria-label={`Add to… ${job}`}>
                      Add to…
                    </Button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content className="z-50 rounded-control border border-line bg-canvas p-1 shadow-menu">
                      {managers.map((m) => (
                        <DropdownMenu.Item
                          className="flex min-h-11 items-center rounded-control px-3 data-[highlighted]:bg-surface data-[disabled]:text-ink-muted"
                          key={m.manager}
                          disabled={m.jobs.some((title) => fold(title) === fold(job))}
                          onSelect={() => addJob(m.manager, job)}
                        >
                          {m.manager}
                        </DropdownMenu.Item>
                      ))}
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-muted">None</p>
        )}
      </section>
      {adding ? (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await onSave([...managers, { manager: name.trim(), jobs: [] }])) {
              setAdding(false);
              setName("");
            }
          }}
        >
          <Label className="grid gap-1 text-label">
            Manager name
            <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} />
          </Label>
          <Button type="submit" disabled={!name.trim() || managers.some((m) => fold(m.manager) === fold(name))}>
            Save manager
          </Button>
        </form>
      ) : (
        <Button onClick={() => setAdding(true)}>Add manager</Button>
      )}
    </div>
  );
}
