/** Android's NotificationManager.INTERRUPTION_FILTER_* values that need a word before a session. */
const DO_NOT_DISTURB_OFF = 1;
const TOTAL_SILENCE = 3;

/**
 * What to say about the phone's Do Not Disturb setting before a session, or null when it's fine
 * (on, with priority or alarms only) or unknown.
 */
export function interruptionNotice(filter: number | undefined): string | null {
  if (filter === DO_NOT_DISTURB_OFF) return "Do Not Disturb is off";
  if (filter === TOTAL_SILENCE) return "Total silence is on: bells won't sound";
  return null;
}
