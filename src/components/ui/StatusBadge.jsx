// Small coloured label. tone: "done" (green) | "planned" (amber) | "danger" (red) | "info" (grey)
export default function StatusBadge({ tone = "info", children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

// Picks a colour and wording for a subscription / license / clinic status.
const MAP = {
  active: ["done", "Active"],
  trial: ["planned", "Trial"],
  expired: ["danger", "Expired"],
  cancelled: ["danger", "Cancelled"],
  suspended: ["danger", "Suspended"],
  revoked: ["danger", "Revoked"],
  none: ["info", "Not started"],
  booked: ["info", "Booked"],
  checked_in: ["planned", "Waiting"],
  in_consultation: ["planned", "With doctor"],
  completed: ["done", "Completed"],
  no_show: ["danger", "No show"],
  draft: ["planned", "Draft"],
  finalized: ["done", "Finalized"],
  issued: ["done", "Issued"],
};

export function StateBadge({ status }) {
  const [tone, label] = MAP[status] || ["info", status];
  return <StatusBadge tone={tone}>{label}</StatusBadge>;
}
