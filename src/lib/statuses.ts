import type { StatusMap } from "@/components/app/StatusBadge";

/** Falls back to the raw value, so a status added by hand is still shown. */
export const statusOf = (map: StatusMap, status: string) =>
  map[status] ?? { label: status, tone: "gray" as const };

export const statusOptions = (map: StatusMap) =>
  Object.entries(map).map(([value, { label }]) => ({ value, label }));

export const PROJECT_STATUS: StatusMap = {
  active: { label: "Active", tone: "green" },
  "on-hold": { label: "On hold", tone: "amber" },
  completed: { label: "Completed", tone: "blue" },
};

export const CLIENT_STATUS: StatusMap = {
  need_follow_up: { label: "Need follow-up", tone: "amber" },
  waiting_payment: { label: "Waiting for payment", tone: "red" },
  in_progress: { label: "In progress", tone: "blue" },
  completed: { label: "Completed", tone: "green" },
};

export const LEAD_STATUS: StatusMap = {
  new: { label: "New", tone: "violet" },
  contacted: { label: "Contacted", tone: "blue" },
  qualified: { label: "Qualified", tone: "amber" },
  converted: { label: "Converted", tone: "green" },
  rejected: { label: "Rejected", tone: "gray" },
};

export const INVOICE_STATUS: StatusMap = {
  pending: { label: "Pending", tone: "amber" },
  paid: { label: "Paid", tone: "green" },
  overdue: { label: "Overdue", tone: "red" },
};

export const PROPOSAL_STATUS: StatusMap = {
  draft: { label: "Draft", tone: "gray" },
  sent: { label: "Sent", tone: "blue" },
  accepted: { label: "Accepted", tone: "green" },
  declined: { label: "Declined", tone: "red" },
};

export const PRIORITY: StatusMap = {
  high: { label: "High", tone: "red" },
  medium: { label: "Medium", tone: "amber" },
  low: { label: "Low", tone: "gray" },
};
