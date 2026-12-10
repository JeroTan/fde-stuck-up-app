import { expect, it } from "vitest";
import type { ManagerGroup, StuckResult } from "@/packages/core/types";
import { filterResults, type ResultsState } from "./filterResults";

const pia: StuckResult = {
  applicationId: "pia",
  candidateName: "Pia Patel",
  email: "pp@example.org",
  manager: "Dana Wu",
  status: "Offer extended",
  statusRead: "Offer Sent",
  jobTitle: "Engineer",
  daysStuck: 14,
  threshold: 7,
  daysOverdue: 7,
  reason: "Offer not answered",
  nextAction: "Follow up",
  flags: [],
  rawStatusDate: "",
  statusDate: null,
  assessmentScore: null,
  note: null,
  extra: {},
  severity: 2,
};
const kai = {
  ...pia,
  applicationId: "kai",
  candidateName: "Kai",
  email: "",
  daysOverdue: 3,
  statusRead: undefined,
  status: "Interview",
  jobTitle: "Plumber",
  reason: "Idle" as const,
};
const flag = {
  ...kai,
  applicationId: "flag",
  daysOverdue: null,
  reason: null,
  flags: ["Missing date" as const],
};
const groups: ManagerGroup[] = [
  {
    manager: "Dana Wu",
    isNoHiringManager: false,
    stuck: [pia, kai],
    actionNeeded: [flag],
    activeCount: 4,
    onTrack: [
      { ...kai, applicationId: "early", daysOverdue: -2, daysStuck: 5, reason: null, nextAction: null },
    ],
  },
  {
    manager: "Jo",
    isNoHiringManager: false,
    stuck: [{ ...kai, applicationId: "jo", daysOverdue: 11, manager: "Jo" }],
    actionNeeded: [],
    onTrack: [],
    activeCount: 1,
  },
];
function ids(state: Partial<ResultsState>) {
  return filterResults(groups, state).groups.map((g) => g.rows.map((r) => r.applicationId));
}
it.each(["a pat", "P@EX", "ginee", "EXTEND", "er sen"])("searches for %s", (q) => {
  expect(ids({ q })).toEqual([["pia"]]);
});
it("searches hiring manager names", () => {
  expect(ids({ q: "NA W" })).toEqual([["flag", "pia", "kai"]]);
});

it.each<[Partial<ResultsState>, string[][]]>([
  [{ manager: ["Jo"] }, [["jo"]]],
  [{ reason: ["Idle"] }, [["kai"], ["jo"]]],
  [{ status: ["Offer extended", "Interview"] }, [["flag", "pia", "kai"], ["jo"]]],
  [{ job: ["Engineer"] }, [["pia"]]],
  [{ from: 3, to: 7 }, [["pia", "kai"]]],
  [{ needAction: true, onTime: true }, [["flag"]]],
  [{ onTime: true }, [["flag", "pia", "kai", "early"], ["jo"]]],
  [{ q: "plUm", reason: ["Idle"], from: 7, manager: ["Dana Wu", "Jo"] }, [["jo"]]],
  [{ from: 12 }, []],
])("applies filter selection %j", (state, expected) => expect(ids(state)).toEqual(expected));

it("counts matching rows against the whole manager group", () => {
  const result = filterResults(groups, { job: ["Engineer"] });
  expect(result.count).toBe(1);
  expect(result.groups[0]).toMatchObject({ stuck: [pia], actionNeeded: [], totalStuck: 2, totalAction: 1 });
});
it("orders each group high to low, low to high, or by the default priority", () => {
  expect(ids({ sort: "candidateName", direction: "desc" })[0]).toEqual(["flag", "pia", "kai"]);
  expect(ids({ sort: "candidateName", direction: "asc" })[0]).toEqual(["flag", "kai", "pia"]);
  expect(ids({})[0]).toEqual(["flag", "pia", "kai"]);
});
it("sorts the flat list across managers and keeps flags first", () => {
  expect(ids({ grouped: false })).toEqual([["flag", "jo", "pia", "kai"]]);
  expect(ids({ grouped: false, onTime: true, sort: "daysOverdue", direction: "asc" })).toEqual([
    ["flag", "early", "kai", "pia", "jo"],
  ]);
});
