import type { Settings, StuckRule } from "../types";
import { templates } from "./templates";

function rule(
  status: string,
  thresholdDays: number,
  reason: StuckRule["reason"],
  nextAction: string,
): StuckRule {
  return { status, thresholdDays, reason, nextAction };
}

export const defaults: Settings = {
  columnMapping: {
    candidateName: "Candidate Name",
    email: "Email",
    jobTitle: "Job Title",
    hiringManager: "Hiring Manager",
    status: "Status",
    statusDate: "Status Date",
    assessmentScore: "Assessment Score",
  },
  managers: [],
  stuckRules: [
    rule("Assessment Completed", 2, "Not called", "Call the candidate"),
    rule("Interview Requested", 3, "Not booked", "Resend the booking link"),
    rule("Offer Sent", 5, "Offer not answered", "Follow up on the offer"),
    rule("New candidate", 7, "Idle", "Review the application"),
    rule(
      "Send Assessment",
      7,
      "Idle",
      "Remind the candidate to finish the assessment",
    ),
    rule("Interview Scheduled", 7, "Idle", "Record the interview outcome"),
  ],
  defaultRule: {
    thresholdDays: 7,
    reason: "Idle",
    nextAction: "Update the candidate's status",
  },
  neverStuckAlsoCalled: [],
  neverStuck: ["Rejected", "Hired"],
  templates,
};
