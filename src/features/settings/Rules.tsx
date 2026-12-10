import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableHeader, TableHead, TableRow, TableCell, TableBody, TableCaption } from "@/components/ui/table";
import { Fragment, useState } from "react";
import type { DefaultRule, Settings, StuckResult, StuckRule } from "@/packages/core/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ThresholdNotch } from "@/components/Severity";
import { plural } from "@/lib/format";

const columns = ["Status", "Stuck after (days)", "Stuck reason", "Next action", "Remove"];
const reasons = ["Not called", "Not booked", "Offer not answered", "Idle"];
const fold = (s: string) => s.trim().toLowerCase();
type EditableRule = StuckRule & { id: number; aliases: string };
const editable = (settings: Settings) => settings.stuckRules.map((r, id) => ({ ...r, id, aliases: (r.alsoCalled ?? []).join(", ") }));

const splitWords = (s: string) => s.split(",").map(word => word.trim()).filter(Boolean);

function AlsoCalled({id, value, change}: {id: string; value: string; change: (text: string) => void}) {
  return <div className="mb-3 max-w-xl space-y-1">
    <Label htmlFor={id}>Also called</Label>
    <Input id={id} value={value} onChange={e => change(e.target.value)} aria-describedby={id + "-help"} />
    <p id={id + "-help"} className="text-label text-ink-muted">Other words your exports use for this status, separated by commas.</p>
  </div>;
}
// table-fixed splits space evenly; Next action holds the longest text, so it gets the rest.
const COL_WIDTH = ["w-[19%]", "w-24", "w-[22%]", "", "w-24"];

export function Rules({
  settings,
  rows,
  save,
  reset,
}: {
  settings: Settings;
  rows: StuckResult[];
  save: (patch: Partial<Settings>) => Promise<boolean>;
  reset: () => Promise<Settings | null>;
}) {
  const [rules, setRules] = useState<EditableRule[]>(() => editable(settings));
  const [fallback, setFallback] = useState<DefaultRule>(settings.defaultRule);
  const [never, setNever] = useState(settings.neverStuck.join(", "));
  const [neverAliases, setNeverAliases] = useState((settings.neverStuckAlsoCalled ?? []).join(", "));
  const [editNever, setEditNever] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [problem, setProblem] = useState("");
  const all = [...rules, { ...fallback, status: "Any other status", id: -1 }];
  function update(id: number, patch: Partial<EditableRule>) {
    if (id === -1) setFallback({ ...fallback, ...patch, reason: "Idle" });
    else setRules(rules.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setProblem("");
  }
  async function submit() {
    if (all.some((r) => !Number.isInteger(r.thresholdDays) || r.thresholdDays < 1 || r.thresholdDays > 365)) {
      setProblem("Enter a number of days from 1 to 365.");
      return;
    }
    if (new Set(rules.map((r) => fold(r.status))).size !== rules.length) {
      setProblem("This status already has a rule.");
      return;
    }
    setProblem("");
    if (
      await save({
        stuckRules: rules.map(({ id, aliases, ...r }) => ({...r, alsoCalled: splitWords(aliases)})),
        defaultRule: fallback,
        neverStuckAlsoCalled: splitWords(neverAliases),
        neverStuck: never
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      })
    )
      setEditNever(false);
  }
  return (
    <div className="space-y-4">
      <p className="text-ink-muted">
        An application is stuck when it stays in a status for more days than its rule allows.
      </p>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="space-y-4"
      >
        <Table className="w-full table-fixed text-left max-[1099px]:block">
          <TableCaption className="sr-only">Stuck rules</TableCaption>
          <TableHeader className="bg-surface max-[1099px]:sr-only">
            <TableRow>
              {columns.map((col, i) => (
                <TableHead
                  key={col}
                  scope="col"
                  id={`rule-col-${i}`}
                  className={"p-2 text-label font-medium " + COL_WIDTH[i]}
                >
                  {col}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="max-[1099px]:block">
            {all.map((r) => {
              const isDefault = r.id === -1;
              const matches = rows.filter(
                (a) =>
                  a.daysStuck !== null &&
                  (isDefault
                    ? !rules.some((rule) => fold(rule.status) === fold(a.statusRead ?? a.status))
                    : fold(r.status) === fold(a.statusRead ?? a.status)),
              );
              const label = (i: number) => (
                <span className="block text-label text-ink-muted min-[1100px]:hidden">{columns[i]}</span>
              );
              return (
                <Fragment key={r.id}>
                  <TableRow className="align-top max-[1099px]:grid max-[1099px]:gap-2 max-[1099px]:pt-4 min-[600px]:max-[1099px]:grid-cols-2">
                    <TableCell className="p-1">
                      {label(0)}
                      {isDefault ? (
                        <span className="block py-2">{r.status}</span>
                      ) : (
                        <Input
                          aria-labelledby="rule-col-0"
                          className="min-[1100px]:border-transparent min-[1100px]:hover:border-edge min-[1100px]:focus:border-edge"
                          value={r.status}
                          onChange={(e) => update(r.id, { status: e.target.value })}
                        />
                      )}
                    </TableCell>
                    <TableCell className="p-1">
                      {label(1)}
                      <Input
                        aria-labelledby="rule-col-1"
                        className="min-[1100px]:border-transparent min-[1100px]:hover:border-edge min-[1100px]:focus:border-edge"
                        type="number"
                        min={1}
                        max={365}
                        value={r.thresholdDays || ""}
                        onChange={(e) => update(r.id, { thresholdDays: Number(e.target.value) })}
                      />
                    </TableCell>
                    <TableCell className="p-1">
                      {label(2)}
                      {isDefault ? (
                        <span className="block py-2">Idle</span>
                      ) : (
                        <NativeSelect
                          aria-labelledby="rule-col-2"
                          className="min-[1100px]:border-transparent min-[1100px]:hover:border-edge min-[1100px]:focus:border-edge"
                          value={r.reason}
                          onChange={(e) => update(r.id, { reason: e.target.value as StuckRule["reason"] })}
                        >
                          {reasons.map((reason) => (
                            <NativeSelectOption key={reason}>{reason}</NativeSelectOption>
                          ))}
                        </NativeSelect>
                      )}
                    </TableCell>
                    <TableCell className="p-1">
                      {label(3)}
                      <Input
                        aria-labelledby="rule-col-3"
                        className="min-[1100px]:border-transparent min-[1100px]:hover:border-edge min-[1100px]:focus:border-edge"
                        value={r.nextAction}
                        onChange={(e) => update(r.id, { nextAction: e.target.value })}
                      />
                    </TableCell>
                    <TableCell>
                      {!isDefault && (
                        <Button
                          variant="quiet"
                          aria-label={`Remove ${r.status || "new rule"}`}
                          onClick={() => setRules(rules.filter((rule) => rule.id !== r.id))}
                        >
                          Remove
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                  <TableRow className="border-b border-line max-[1099px]:block">
                    <TableCell colSpan={5} className="px-2 pb-3 max-[1099px]:block">
                      {"aliases" in r && <AlsoCalled id={`also-called-${r.id}`} value={r.aliases} change={aliases => update(r.id, {aliases})} />}
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-label text-ink-muted">
                        {matches.length ? (
                          Array.from(new Set(matches.map((a) => a.daysStuck!)))
                            .sort((a, b) => a - b)
                            .map((days) => {
                              const ratio = days / Math.max(1, r.thresholdDays);
                              const severity =
                                ratio > 1
                                  ? 2 + Math.min(14, days - r.thresholdDays) / 14
                                  : ratio <= 0.8
                                    ? ratio / 0.8
                                    : 5 * ratio - 3;
                              return (
                                <span key={days} className="inline-flex items-center gap-1.5">
                                  <ThresholdNotch
                                    daysStuck={days}
                                    threshold={r.thresholdDays}
                                    severity={severity}
                                    className="w-12"
                                  />
                                  {plural(days, "day", "days")}
                                </span>
                              );
                            })
                        ) : (
                          <span>No dated applications in this status.</span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
        <Button
          onClick={() =>
            setRules([
              ...rules,
              {
                id: Math.max(-1, ...rules.map((r) => r.id)) + 1,
                aliases: "",
                status: "",
                thresholdDays: 7,
                reason: "Idle",
                nextAction: "",
              },
            ])
          }
        >
          Add rule
        </Button>
        <div>
          {editNever ? (
            <Label>
              Never stuck (separate statuses with commas)
              <Input autoFocus className="mt-1" value={never} onChange={(e) => setNever(e.target.value)} />
            </Label>
          ) : (
            <p>
              Never stuck: {never}{" "}
              <Button variant="quiet" onClick={() => setEditNever(true)}>
                Edit
              </Button>
            </p>
          )}
        </div>
        <AlsoCalled id="never-also-called" value={neverAliases} change={setNeverAliases} />
        {problem && <p role="alert">{problem}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary">
            Save rules
          </Button>
          <Button onClick={() => setConfirm(true)}>Reset to default</Button>
        </div>
      </form>
      <Dialog
        open={confirm}
        onOpenChange={setConfirm}
      >
        <DialogContent>
          <DialogTitle className="mb-4 pr-12 text-section font-semibold">Reset stuck rules?</DialogTitle>
          <DialogDescription className="mb-4 text-body text-ink-muted">Your changes will be replaced with the original rules.</DialogDescription>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              onClick={async () => {
                setConfirm(false);
                const s = await reset();
                if (s) {
                  setRules(editable(s));
                  setFallback(s.defaultRule);
                  setNever(s.neverStuck.join(", "));
                  setNeverAliases((s.neverStuckAlsoCalled ?? []).join(", "));
                  setEditNever(false);
                  setProblem("");
                }
              }}
            >
              Reset rules
            </Button>
            <Button onClick={() => setConfirm(false)}>Keep my changes</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
