const DATE_TIME = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
});

/** Example: "Dec 22, 2026, 12:30 PM UTC". */
export function formatDateTime(d: Date): string {
  return `${DATE_TIME.format(d)} UTC`;
}

/** Example: 0 gives "Today", 5 gives "5d ago". */
export function formatAge(days: number): string {
  return days <= 0 ? "Today" : `${days}d ago`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Example: "kyc.case.approval_recorded" gives "Case approval recorded". */
export function humanizeAction(action: string): string {
  const parts = action.split(".");
  const verb = (parts[parts.length - 1] ?? action).replaceAll("_", " ");
  const entity = parts.length > 2 ? parts[parts.length - 2]?.replaceAll("_", " ") : undefined;
  return capitalize(entity ? `${entity} ${verb}` : verb);
}

/** Example: "requiredApprovals" gives "Required approvals". */
export function humanizeKey(key: string): string {
  return capitalize(
    key
      .replace(/_?[cC]ents$/, "")
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replaceAll("_", " ")
      .toLowerCase(),
  );
}

const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatDetailValue(key: string, value: unknown): string {
  if (value === null || value === undefined) return "none";
  if (typeof value === "number" && /_?[cC]ents$/.test(key)) return USD.format(value / 100);
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value === "object" && !Array.isArray(value)) {
    return Object.entries(value)
      .map(([k, v]) => `${humanizeKey(k).toLowerCase()} ${formatDetailValue(k, v)}`)
      .join(", ");
  }
  return JSON.stringify(value);
}
