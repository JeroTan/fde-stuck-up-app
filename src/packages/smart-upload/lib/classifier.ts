import type { Laya } from "@receptron/laya";
import type { Classifier, Field, Settings } from "../../core/types";

const fields: Record<string, Field> = {
  candidate_name: "candidateName",
  email: "email",
  job_title: "jobTitle",
  hiring_manager: "hiringManager",
  status: "status",
  status_date: "statusDate",
  assessment_score: "assessmentScore",
};
const columnCriteria = {
  candidate_name: "the full name of the person who applied for the job",
  email: "the applicant's email address",
  job_title: "the job, position or role applied for",
  hiring_manager: "the name of the manager responsible for hiring",
  status: "the applicant's current step in the hiring process",
  status_date: "the date the current step or status was set",
  assessment_score: "a numeric test or assessment score",
  other: "anything else, such as notes, source, phone, location or an id",
};
const descriptions = new Map(
  Object.entries({
    "New candidate": "just applied or newly submitted; nobody has reviewed it yet",
    "Send Assessment": "a test was sent; waiting for the applicant to do it",
    "Assessment Completed": "the applicant finished the test",
    "Interview Requested": "an interview was asked for but no time is booked",
    "Interview Scheduled": "an interview is booked or happening",
    "Offer Sent": "a job offer is out, waiting for a yes or no",
  }),
);

export function localClassifier(
  modelDir: string,
  enabled: () => boolean,
  verify: () => Promise<boolean>,
  settings: () => Settings,
) {
  let model: Laya | undefined;
  let timer: NodeJS.Timeout | undefined;
  let pending = Promise.resolve();
  function enqueue<T>(run: () => Promise<T>) {
    const result = pending.then(run);
    pending = result.then(
      () => {},
      () => {},
    );
    return result;
  }
  function release() {
    return enqueue(async () => {
      clearTimeout(timer);
      const old = model;
      model = undefined;
      await old?.close();
    });
  }
  function classify(states: unknown[], instructions: string, criteria: Record<string, string>) {
    return enqueue(async () => {
      clearTimeout(timer);
      const unsure = { choice: "other", confidence: 0 };
      try {
        if (!states.length || !enabled()) return states.map(() => unsure);
        if (!model) {
          if (!(await verify())) return states.map(() => unsure);
          const { Laya } = await import("@receptron/laya");
          if (!enabled()) return states.map(() => unsure);
          model = await Laya.load({ modelDir });
        }
        const answers = [];
        for (const state of states) {
          const {
            answers: { match },
          } = await model.systemOne(state, { match: { type: "choice", instructions, criteria } });
          answers.push({
            choice:
              Object.hasOwn(criteria, match.choice) && match.answer_confidence >= 0.7
                ? match.choice
                : "other",
            confidence: match.answer_confidence,
          });
        }
        return answers;
      } catch {
        return states.map(() => unsure);
      } finally {
        if (model)
          timer = setTimeout(() => {
            void release().catch(() => {});
          }, 300_000).unref();
      }
    });
  }
  const classifier: Classifier = {
    async classifyColumns(columns) {
      const states = columns.map(({ header, samples }) => ({
        column_header: header,
        sample_values: samples.filter((s) => s.trim()).slice(0, 4),
      }));
      const answers = await classify(
        states,
        "Which field does this spreadsheet column of a job applicant list hold?",
        columnCriteria,
      );
      return answers.map(({ choice, confidence }) => ({ field: fields[choice] ?? "other", confidence }));
    },
    async classifyStatuses(words) {
      const { stuckRules, neverStuck } = settings();
      const final = new Set(neverStuck.map((s) => s.trim().toLowerCase()));
      const criteria = Object.fromEntries(
        stuckRules
          .filter((rule) => !final.has(rule.status.trim().toLowerCase()))
          .map((rule) => [
            rule.status,
            descriptions.get(rule.status) ?? `${rule.status}: ${rule.nextAction}`,
          ]),
      );
      criteria.other = "none of these";
      const answers = await classify(
        words.map((status) => ({ status })),
        "Which hiring step does this applicant status mean?",
        criteria,
      );
      return answers.map(({ choice, confidence }) => ({ status: choice, confidence }));
    },
  };
  return { classifier, release };
}
