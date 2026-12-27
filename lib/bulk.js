import { parseWhen, buildCode, isValidZone } from './timestamp.js';
export const columns = ['Event', 'Read as', 'Code', 'Countdown code'];
/** Lines such as "Raid night | Jan 9 8pm". A tab works too, and so does a comma after the name. */
export function run(text, { tz = 'UTC', style = 'F', now } = {}) {
  if (!isValidZone(tz)) return { rows: [], note: 'Pick a time zone from the list, such as America/New_York' };
  const at = now ?? Math.floor(Date.now() / 1000);
  const rows = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((input) => {
    const cut = /^(.*?)\s*[|\t]\s*(.+)$/.exec(input);
    const comma = /^([^,]+),\s*(.+)$/.exec(input);
    let name = cut ? cut[1] : '', when = parseWhen(cut ? cut[2] : input, { tz, now: at });
    if (!cut && !when.ok && comma) { name = comma[1]; when = parseWhen(comma[2], { tz, now: at }); }
    if (!when.ok) return { input, error: when.error };
    const seen = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(when.unix * 1000));
    const warn = when.status === 'gap' ? ' (clocks skip this time)' : when.status === 'overlap' ? ' (happens twice; first one used)' : '';
    return { input, cells: [name, seen + warn, buildCode(when.unix, style), buildCode(when.unix, 'R')] };
  });
  return { rows, note: rows.length ? `${rows.filter((r) => !r.error).length} of ${rows.length} dates read, in ${tz}` : '' };
}
