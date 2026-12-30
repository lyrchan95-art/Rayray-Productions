const fmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York', hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});
const parts = (ms) => Object.fromEntries(fmt.formatToParts(ms).map((p) => [p.type, p.value]));

export const etDate = (ms) => { const p = parts(ms); return `${p.year}-${p.month}-${p.day}`; };

/** "2026-12-30" + "09:30" New York time -> epoch ms, across daylight saving. */
export function etToMs(date, hhmm) {
  const guess = Date.parse(`${date}T${hhmm}:00Z`);
  const p = parts(guess);
  const seen = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
  return guess + (guess - seen);
}
