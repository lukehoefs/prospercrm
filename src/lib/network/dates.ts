// Date helpers on plain YYYY-MM-DD strings, in UTC so server and browser agree.

export function todayIso(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Add working days, skipping Saturday and Sunday. */
export function addWorkdays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  let left = Math.max(0, Math.ceil(days));
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) left--;
  }
  return d.toISOString().slice(0, 10);
}

/** b − a in calendar days. */
export function daysBetween(a: string, b: string): number {
  const ms = Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function formatDay(iso: string, locale: "en" | "es" = "en"): string {
  return new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString(
    locale === "es" ? "es-MX" : "en-US",
    { month: "short", day: "numeric", timeZone: "UTC" },
  );
}

export function formatWhen(isoTs: string, locale: "en" | "es" = "en"): string {
  return new Date(isoTs).toLocaleString(locale === "es" ? "es-MX" : "en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    // Prosper's plant clock, so server and browser render the same text.
    timeZone: "America/Tijuana",
  });
}
