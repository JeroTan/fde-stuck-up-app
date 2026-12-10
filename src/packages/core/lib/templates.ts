export const templates = {
  manager_summary: {
    subject: "Your stuck candidates, as of {as_of_date}",
    body: "Hi {manager_name},\n\nThese {stuck_count} applications have waited longer than usual as of {as_of_date}. Most overdue first:\n\n{stuck_list}\n\n{action_needed_list}\n\nCould you take the next action on each one this week? Reply if any are already handled.\n\nThanks",
  },
  candidate_not_called: {
    subject: "Your {job_title} assessment: next step",
    body: "Hi {candidate_first_name},\n\nThanks for completing the assessment for the {job_title} role. We'd like to talk with you about the next step. What times work for a short call this week?\n\nThanks",
  },
  candidate_not_booked: {
    subject: "Booking your {job_title} interview",
    body: "Hi {candidate_first_name},\n\nWe invited you to interview for the {job_title} role and haven't seen a booking yet. Reply with 2 or 3 times that suit you this week and we'll confirm one.\n\nThanks",
  },
  candidate_offer_not_answered: {
    subject: "Your {job_title} offer",
    body: "Hi {candidate_first_name},\n\nWe're checking in on the offer we sent for the {job_title} role. If you have questions, reply and we'll answer them. Let us know your decision when you're ready.\n\nThanks",
  },
  candidate_idle: {
    subject: "Your {job_title} application",
    body: "Hi {candidate_first_name},\n\nWe're still working on your application for the {job_title} role and wanted to keep you updated. We'll contact you about the next step.\n\nThanks",
  },
};
