// The app is in English, so dates are too, whatever the phone's language.
const LOCALE = "en-GB";

/** "Sun 13 Dec", with the year once it isn't this one. */
export function formatDay(date: Date): string {
  const thisYear = date.getFullYear() === new Date().getFullYear();
  return date
    .toLocaleDateString(LOCALE, {
      weekday: "short",
      day: "numeric",
      month: "short",
      ...(thisYear ? null : { year: "numeric" }),
    })
    .replace(",", "");
}

/** "13 Dec" */
export function formatDayShort(date: Date): string {
  return date.toLocaleDateString(LOCALE, { day: "numeric", month: "short" });
}

/** "Sun" */
export function formatWeekday(date: Date): string {
  return date.toLocaleDateString(LOCALE, { weekday: "short" });
}

/** "06:30" */
export function formatTime(date: Date): string {
  return date.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" });
}
