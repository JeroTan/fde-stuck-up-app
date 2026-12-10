import type { Classifier, Settings, StatusMatch } from "../types";
import { fold } from "./upload";

const builtIn = new Map([
  ["applied", "New candidate"],
  ["offer", "Offer Sent"],
  ["offer extended", "Offer Sent"],
  ["interview", "Interview Scheduled"],
  ["interviewing", "Interview Scheduled"],
  ...["withdrawn", "declined", "not selected", "offer accepted"].map(
    (word) => [word, null] as const,
  ),
]);

export function statusReader(settings: Settings) {
  const rules = new Map(settings.stuckRules.map((rule) => [fold(rule.status), rule.status]));
  const names = new Map<string, { target: string | null; method: "exact" | "alias" | "saved" }>();
  for (const [word, target] of builtIn) {
    const canonical = target === null ? null : rules.get(fold(target));
    if (canonical !== undefined) names.set(word, { target: canonical, method: "alias" });
  }
  for (const word of settings.neverStuckAlsoCalled ?? [])
    names.set(fold(word), { target: null, method: "saved" });
  for (const rule of settings.stuckRules)
    for (const word of rule.alsoCalled ?? [])
      names.set(fold(word), { target: rule.status, method: "saved" });
  for (const word of settings.neverStuck) names.set(fold(word), { target: null, method: "exact" });
  for (const [word, target] of rules) names.set(word, { target, method: "exact" });
  return names;
}

export async function predictStatuses(
  words: string[],
  settings: Settings,
  classifier?: Classifier,
) {
  const predictions = new Map<string, string>();
  const known = statusReader(settings);
  const unsure = words.filter((word) => word && !known.has(fold(word)));
  if (!classifier || !unsure.length) return predictions;
  const targets = new Set(settings.stuckRules.map((rule) => fold(rule.status)));
  const answers = await classifier.classifyStatuses(unsure);
  unsure.forEach((word, i) => {
    const answer = answers[i];
    if (!(answer?.confidence >= 0.7)) return;
    const target = fold(answer.status);
    // An inferred Final status would hide the Application from its Hiring Manager.
    if (target !== "final" && target !== "other" && targets.has(target))
      predictions.set(fold(word), answer.status);
  });
  return predictions;
}

export function rememberStatuses(
  words: string[],
  settings: Settings,
  predictions: Map<string, string>,
) {
  const known = statusReader(settings);
  const matches: StatusMatch[] = [];
  for (const word of words) {
    const read = known.get(fold(word));
    if (read?.method === "exact") continue;
    const prediction = predictions.get(fold(word));
    const rule = settings.stuckRules.find((r) =>
      read ? r.status === read.target : prediction && fold(r.status) === fold(prediction),
    );
    const method = read?.method ?? (rule ? "smart" : "default");
    if (method === "alias" || method === "smart") {
      const aliases = rule ? (rule.alsoCalled ??= []) : (settings.neverStuckAlsoCalled ??= []);
      if (!aliases.some((alias) => fold(alias) === fold(word))) aliases.push(word);
    }
    matches.push({
      word,
      target:
        rule?.status ??
        (read?.target === null
          ? "Never stuck"
          : `Any other status (${settings.defaultRule.thresholdDays} days)`),
      method,
    });
  }
  return matches;
}
