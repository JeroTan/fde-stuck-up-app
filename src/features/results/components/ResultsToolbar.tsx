import { useMemo, useState } from "react";
import { CaretDownIcon, XIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";
import type { ManagerGroup } from "@/packages/core/types";
import { facets, type Facet, type ResultsState } from "../filterResults";
import { updateAddress, clearFilters } from "../resultsAddress";

const facetKeys = Object.keys(facets) as Facet[];

function FacetMenu({ facet, options, selected }: { facet: Facet; options: string[]; selected: string[] }) {
  const [query, setQuery] = useState("");
  const toggle = (value: string, checked: boolean) =>
    updateAddress({
      [facet]: checked ? [...selected, value] : selected.filter((v) => v !== value),
    });
  if (options.length > 8) {
    const visible = options.filter((option) => option.toLowerCase().includes(query.toLowerCase()));
    return (
      <Dialog onOpenChange={() => setQuery("")}>
        <DialogTrigger asChild>
          <Button>
            {facets[facet]} <CaretDownIcon aria-hidden="true" />
          </Button>
        </DialogTrigger>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>{facets[facet]}</DialogTitle>
          <Input
            type="search"
            className="my-3"
            aria-label={`Search ${facets[facet]}`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {visible.map((option) => (
            <Label key={option} className="flex min-h-11 items-center gap-2 wrap-anywhere">
              <input
                type="checkbox"
                checked={selected.includes(option)}
                onChange={(e) => toggle(option, e.target.checked)}
              />
              {option}
            </Label>
          ))}
          {!visible.length && <p>Nothing matches your search or filters.</p>}
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button disabled={!options.length}>
          {facets[facet]} <CaretDownIcon aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" collisionPadding={12} className="max-w-[calc(100vw-1.5rem)]">
        {options.map((option) => (
          <DropdownMenuCheckboxItem
            key={option}
            checked={selected.includes(option)}
            className="min-h-11 wrap-anywhere"
            onSelect={(e) => e.preventDefault()}
            onCheckedChange={(checked) => toggle(option, checked === true)}
          >
            {option}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Toggle({
  id,
  label,
  checked,
  change,
}: {
  id: string;
  label: string;
  checked: boolean;
  change: (v: boolean) => void;
}) {
  return (
    <Label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-2">
      <Switch id={id} checked={checked} onCheckedChange={change} />
      {label}
    </Label>
  );
}

export function filterChips(state: ResultsState, table: boolean) {
  const chips: { label: string; remove: ResultsState }[] = [];
  if (state.q) chips.push({ label: `Search: ${state.q}`, remove: { q: undefined } });
  for (const key of facetKeys) {
    for (const value of state[key] ?? [])
      chips.push({
        label: `${key === "manager" ? "Manager" : facets[key]}: ${value}`,
        remove: { [key]: state[key]?.filter((v) => v !== value) },
      });
  }
  const { from, to } = state;
  if (from !== undefined || to !== undefined) {
    const range = from === undefined ? `up to ${to}` : to === undefined ? `${from}+` : `${from}–${to}`;
    chips.push({ label: `Overdue: ${range} days`, remove: { from: undefined, to: undefined } });
  }
  if (state.needAction) chips.push({ label: "Need action only", remove: { needAction: undefined } });
  const defaultOnTime = !table;
  if (state.onTime !== undefined && state.onTime !== defaultOnTime) {
    chips.push({
      label: table ? "Show on time too" : "Show on time too: off",
      remove: { onTime: undefined },
    });
  }
  return chips;
}

export function ResultsToolbar({
  groups,
  state,
  table,
  chips,
  noMatches,
}: {
  groups: ManagerGroup[];
  state: ResultsState;
  table: boolean;
  chips: ReturnType<typeof filterChips>;
  noMatches: boolean;
}) {
  const options = useMemo(() => {
    const rows = groups.flatMap((g) => [...g.actionNeeded, ...g.stuck, ...g.onTrack]);
    const sorted = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b));
    return {
      manager: groups.map((g) => g.manager),
      status: sorted(rows.map((r) => r.status)),
      job: sorted(rows.map((r) => r.jobTitle)),
      reason: sorted(rows.flatMap((r) => (r.reason ? [r.reason] : []))),
    };
  }, [groups]);
  return (
    <div role="group" aria-label="Results filters" className="my-4 space-y-2 border-y border-line py-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          className="max-w-full flex-[1_1_16rem]"
          type="search"
          aria-label="Search results"
          placeholder="Name, email, job, manager or status"
          value={state.q}
          onChange={(e) => updateAddress({ q: e.target.value })}
        />
        {facetKeys.map((key) => (
          <FacetMenu key={key} facet={key} options={options[key]} selected={state[key] ?? []} />
        ))}
        <Dialog>
          <DialogTrigger asChild>
            <Button>
              Days overdue <CaretDownIcon aria-hidden="true" />
            </Button>
          </DialogTrigger>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Days overdue</DialogTitle>
            <div className="mt-4 flex gap-3">
              {(["from", "to"] as const).map((key) => (
                <Label key={key} className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                  {key === "from" ? "From" : "To"}
                  <Input
                    type="number"
                    step="1"
                    value={state[key] ?? ""}
                    onChange={(e) =>
                      updateAddress({ [key]: e.target.value === "" ? undefined : e.target.valueAsNumber })
                    }
                  />
                </Label>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="flex flex-wrap items-center gap-x-5">
        <Toggle
          id="need-action"
          label="Need action only"
          checked={!!state.needAction}
          change={(v) => updateAddress({ needAction: v || undefined })}
        />
        <Toggle
          id="on-time"
          label="Show on time too"
          checked={state.onTime ?? !table}
          change={(v) => updateAddress({ onTime: v })}
        />
        {table && (
          <Toggle
            id="group-manager"
            label="Group by manager"
            checked={state.grouped !== false}
            change={(v) => updateAddress({ grouped: v ? undefined : false })}
          />
        )}
      </div>
      {!!chips.length && (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <Badge
              asChild
              key={chip.label}
              variant="outline"
              className="min-h-8 max-w-full text-label whitespace-normal"
            >
              <button
                type="button"
                aria-label={`Remove ${chip.label}`}
                onClick={() => updateAddress(chip.remove)}
              >
                <span className="wrap-anywhere">{chip.label}</span>
                <XIcon aria-hidden="true" />
              </button>
            </Badge>
          ))}
          {!noMatches && (
            <Button variant="link" onClick={clearFilters}>
              Clear all
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
