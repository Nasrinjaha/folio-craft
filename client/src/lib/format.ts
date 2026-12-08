// Display formatting for API values.

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "2026-11-20" → "Nov 20, 2026". The API sends calendar dates; formatting in UTC avoids a day shift. */
export function formatDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? isoDate : dateFormat.format(date);
}

/** 6 → "6 min read". */
export function formatReadTime(minutes: number): string {
  return `${minutes} min read`;
}

/** (2022, null, true) → "2022 — Present"; (2019, 2019, false) → "2019". */
export function formatYears(startYear: number, endYear: number | null, isCurrent: boolean): string {
  if (isCurrent || endYear === null) return `${startYear} — Present`;
  return endYear === startYear ? String(startYear) : `${startYear} — ${endYear}`;
}
