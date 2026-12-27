// Dates, time zones and Discord codes. No dependencies.

// ../../discordtime/src/lib/timestamp.ts
var STYLES = [
  { code: "t", name: "Short time", documented: true, note: "Hour and minute." },
  { code: "T", name: "Long time", documented: true, note: "Hour, minute and second." },
  { code: "d", name: "Short date", documented: true, note: "Numeric date." },
  { code: "D", name: "Long date", documented: true, note: "Month spelled out." },
  { code: "f", name: "Short date/time", documented: true, note: "Long date plus short time. This is the default when no style is given." },
  { code: "F", name: "Long date/time", documented: true, note: "Adds the weekday." },
  { code: "s", name: "Numeric date/time", documented: false, note: "Not in Discord’s developer docs. Community reports say current clients render it, so test it in your own server first." },
  { code: "S", name: "Numeric date/long time", documented: false, note: "Not in Discord’s developer docs. Same caveat as s." },
  { code: "R", name: "Relative", documented: true, note: "Counts up or down and updates live, for example “in 3 hours”." }
];
var STYLE_CODES = STYLES.map((s) => s.code);
function buildCode(unix, style) {
  return `<t:${Math.trunc(unix)}:${style}>`;
}
var dtfCache = /* @__PURE__ */ new Map();
function partsFormatter(tz) {
  let f = dtfCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric"
    });
    dtfCache.set(tz, f);
  }
  return f;
}
function unixToLocalParts(unix, tz) {
  const p = {};
  for (const part of partsFormatter(tz).formatToParts(new Date(unix * 1e3))) {
    if (part.type !== "literal") p[part.type] = Number(part.value);
  }
  return { year: p.year, month: p.month, day: p.day, hour: p.hour === 24 ? 0 : p.hour, minute: p.minute, second: p.second };
}
function tzOffsetMinutes(unix, tz) {
  const l = unixToLocalParts(Math.floor(unix), tz);
  const asUtc = Date.UTC(l.year, l.month - 1, l.day, l.hour, l.minute, l.second) / 1e3;
  return Math.round((asUtc - Math.floor(unix)) / 60);
}
function isValidZone(tz) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
function resolveLocal(p, tz) {
  const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) / 1e3;
  const before = tzOffsetMinutes(wall - 86400, tz);
  const after = tzOffsetMinutes(wall + 86400, tz);
  const valid = /* @__PURE__ */ new Set();
  for (const o of /* @__PURE__ */ new Set([before, after])) {
    const t = wall - o * 60;
    if (tzOffsetMinutes(t, tz) === o) valid.add(t);
  }
  if (valid.size === 0) {
    return { status: "gap", unix: wall - before * 60, alternatives: [] };
  }
  const list = [...valid].sort((a, b) => a - b);
  return { status: list.length > 1 ? "overlap" : "ok", unix: list[0], alternatives: list };
}
var STYLE_OPTS = {
  t: { timeStyle: "short" },
  T: { timeStyle: "medium" },
  d: { year: "numeric", month: "numeric", day: "numeric" },
  D: { dateStyle: "long" },
  f: { dateStyle: "long", timeStyle: "short" },
  F: { dateStyle: "full", timeStyle: "short" },
  s: { year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" },
  S: { year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit" }
};
function relativeText(unix, now, locale) {
  const diff = unix - now;
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "always" });
  if (abs < 45) return rtf.format(Math.round(diff), "second");
  if (abs < 45 * 60) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 22 * 3600) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 26 * 86400) return rtf.format(Math.round(diff / 86400), "day");
  if (abs < 320 * 86400) return rtf.format(Math.round(diff / (30.44 * 86400)), "month");
  return rtf.format(Math.round(diff / (365.25 * 86400)), "year");
}
function formatStamp(unix, style, o) {
  if (style === "R") return relativeText(unix, o.now ?? Math.floor(Date.now() / 1e3), o.locale);
  const opts = { ...STYLE_OPTS[style], timeZone: o.tz };
  if (o.hour12 !== null && o.hour12 !== void 0 && (style !== "d" && style !== "D")) opts.hour12 = o.hour12;
  return new Intl.DateTimeFormat(o.locale, opts).format(new Date(unix * 1e3));
}
function decodeStamp(input) {
  const s = input.trim();
  const m = /^<t:(-?\d{1,14})(?::([tTdDfFsSR]))?>$/.exec(s) ?? /^(-?\d{1,14})$/.exec(s);
  if (!m) return null;
  let n = Number(m[1]);
  let fromMillis = false;
  if (Math.abs(n) >= 1e11) {
    n = Math.trunc(n / 1e3);
    fromMillis = true;
  }
  return { unix: n, style: m[2] ?? null, fromMillis };
}
function allZones() {
  const fn = Intl.supportedValuesOf;
  const list = fn ? fn("timeZone") : [];
  const set = new Set(list);
  set.add("UTC");
  return [...set].sort();
}
var LOCALES = [
  { code: "en-US", label: "English (US)" },
  { code: "en-GB", label: "English (UK)" },
  { code: "de", label: "Deutsch" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "pt-BR", label: "Português (BR)" },
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" }
];
function formatOffset(min) {
  const sign = min < 0 ? "-" : "+";
  const a = Math.abs(min);
  return `UTC${sign}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
}
function zoneAbbr(unix, tz, locale = "en-US") {
  const part = new Intl.DateTimeFormat(locale, { timeZone: tz, timeZoneName: "short" }).formatToParts(new Date(unix * 1e3)).find((p) => p.type === "timeZoneName");
  const v = part?.value ?? tz;
  return v === "GMT+0" ? "GMT" : v;
}
function nextTransition(tz, from, days = 400) {
  const step = 6 * 3600;
  let prevT = from;
  let prevO = tzOffsetMinutes(prevT, tz);
  for (let t = from + step; t <= from + days * 86400; t += step) {
    const o = tzOffsetMinutes(t, tz);
    if (o !== prevO) {
      let lo = prevT;
      let hi = t;
      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (tzOffsetMinutes(mid, tz) === prevO) lo = mid;
        else hi = mid;
      }
      return { unix: hi, fromOffset: prevO, toOffset: o };
    }
    prevT = t;
    prevO = o;
  }
  return null;
}
var ZONE_ALIASES = {
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Europe/Kiev": "Europe/Kyiv",
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
  "Atlantic/Faeroe": "Atlantic/Faroe",
  "Pacific/Truk": "Pacific/Chuuk",
  "Pacific/Ponape": "Pacific/Pohnpei",
  "Asia/Dacca": "Asia/Dhaka",
  "Asia/Thimbu": "Asia/Thimphu",
  "Asia/Ulan_Bator": "Asia/Ulaanbaatar",
  "America/Godthab": "America/Nuuk",
  "Europe/Uzhgorod": "Europe/Kyiv",
  "Europe/Zaporozhye": "Europe/Kyiv",
  "US/Eastern": "America/New_York",
  "US/Central": "America/Chicago",
  "US/Mountain": "America/Denver",
  "US/Pacific": "America/Los_Angeles"
};
function canonicalZone(tz) {
  const c = ZONE_ALIASES[tz];
  return c && isValidZone(c) ? c : tz;
}
function detectZone() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz && isValidZone(tz) ? canonicalZone(tz) : "UTC";
  } catch {
    return "UTC";
  }
}
function understoodText(unix, tz, zoneLabel, locale = "en-US") {
  const when = new Intl.DateTimeFormat(locale, { timeZone: tz, weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(unix * 1e3));
  return zoneLabel === tz ? `Read as ${when} (${tz}).` : `Read as ${zoneLabel} time: ${when} in ${tz}.`;
}

// ../../discordtime/src/lib/parse.ts
var FIXED = {
  utc: 0,
  gmt: 0,
  z: 0,
  est: -300,
  edt: -240,
  cst: -360,
  cdt: -300,
  mst: -420,
  mdt: -360,
  pst: -480,
  pdt: -420,
  akst: -540,
  akdt: -480,
  hst: -600,
  cet: 60,
  cest: 120,
  eet: 120,
  eest: 180,
  bst: 60,
  wet: 0,
  west: 60,
  msk: 180,
  jst: 540,
  kst: 540,
  sgt: 480,
  hkt: 480,
  pht: 480,
  aest: 600,
  aedt: 660,
  acst: 570,
  awst: 480,
  nzst: 720,
  nzdt: 780,
  ist: 330
  // India. Ambiguous with Irish/Israel time; we take India, the common case.
};
var IANA = {
  et: "America/New_York",
  ct: "America/Chicago",
  mt: "America/Denver",
  pt: "America/Los_Angeles"
};
var MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
var WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
function addDays(p, n) {
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day + n));
  return { ...p, year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}
function weekdayOf(p) {
  return new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay();
}
function validDate(y, m, d) {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}
function parseClock(s) {
  let rest = s;
  if (/\bnoon\b/.test(rest)) return { clock: { hour: 12, minute: 0, second: 0 }, rest: rest.replace(/\bnoon\b/, " ") };
  if (/\bmidnight\b/.test(rest)) return { clock: { hour: 0, minute: 0, second: 0 }, rest: rest.replace(/\bmidnight\b/, " ") };
  let m = null;
  for (const cand of rest.matchAll(/(?:^|\s)(\d{1,2})(?::(\d{2}))?(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?(?=\s|$)/g)) {
    if (cand[2] || cand[4]) {
      m = cand;
      break;
    }
  }
  if (!m) return { clock: null, rest };
  const mer = m[4]?.replace(/\./g, "");
  let hour = Number(m[1]);
  const minute = m[2] ? Number(m[2]) : 0;
  const second = m[3] ? Number(m[3]) : 0;
  if (minute > 59 || second > 59) return { clock: null, rest, bad: true };
  if (mer) {
    if (hour < 1 || hour > 12) return { clock: null, rest, bad: true };
    if (mer === "pm" && hour < 12) hour += 12;
    if (mer === "am" && hour === 12) hour = 0;
  } else if (hour > 23) {
    return { clock: null, rest, bad: true };
  }
  rest = rest.slice(0, m.index) + " " + rest.slice(m.index + m[0].length);
  return { clock: { hour, minute, second }, rest };
}
function parseWhen(input, opts) {
  let s = " " + input.toLowerCase().replace(/[,@]/g, " ").replace(/\s+/g, " ").trim() + " ";
  s = s.replace(/\b(at|on|the|of)\b/g, " ").replace(/(\d)(st|nd|rd|th)\b/g, "$1").replace(/\s+/g, " ");
  if (s.trim() === "") return { ok: false, error: "Type a date or time, for example “tomorrow 8pm”." };
  if (/^\s*now\s*$/.test(s)) return { ok: true, unix: opts.now, status: "ok", alternatives: [], zoneLabel: opts.tz };
  const rel = /^\s*in\s+(an?|\d+(?:\.\d+)?)\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?)\s*$/.exec(s);
  if (rel) {
    const n = rel[1].startsWith("a") ? 1 : Number(rel[1]);
    const u = rel[2];
    const mult = u.startsWith("s") ? 1 : u.startsWith("m") ? 60 : u.startsWith("h") ? 3600 : u.startsWith("d") ? 86400 : 604800;
    return { ok: true, unix: Math.round(opts.now + n * mult), status: "ok", alternatives: [], zoneLabel: opts.tz };
  }
  let fixedOffset = null;
  let zone = opts.tz;
  let zoneLabel = opts.tz;
  const off = /\b(?:utc|gmt)\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?\b|\s([+-])(\d{2}):?(\d{2})\s*$/.exec(s);
  if (off) {
    const sign = (off[1] ?? off[4]) === "-" ? -1 : 1;
    const h = Number(off[2] ?? off[5]);
    const mi = Number(off[3] ?? off[6] ?? 0);
    fixedOffset = sign * (h * 60 + mi);
    zoneLabel = `UTC${sign < 0 ? "-" : "+"}${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`;
    s = s.replace(off[0], " ");
  } else {
    const abbr = /\s([a-z]{1,5})\s*$/.exec(s);
    if (abbr && (abbr[1] in FIXED || abbr[1] in IANA)) {
      if (abbr[1] in IANA) {
        zone = IANA[abbr[1]];
        zoneLabel = abbr[1].toUpperCase();
      } else {
        fixedOffset = FIXED[abbr[1]];
        zoneLabel = abbr[1].toUpperCase();
      }
      s = s.slice(0, abbr.index) + " ";
    }
  }
  if (!isValidZone(zone)) return { ok: false, error: "Pick a valid time zone." };
  const readZone = fixedOffset === null ? zone : "UTC";
  const nowReading = fixedOffset === null ? opts.now : opts.now + fixedOffset * 60;
  const today = unixToLocalParts(nowReading, readZone);
  const c = parseClock(s);
  if (c.bad) return { ok: false, error: "That time does not look right." };
  s = " " + c.rest.replace(/\s+/g, " ").trim() + " ";
  let date = null;
  let dayWord = false;
  let m;
  if (m = /\b(today|tomorrow|yesterday|tonight)\b/.exec(s)) {
    const add = m[1] === "tomorrow" ? 1 : m[1] === "yesterday" ? -1 : 0;
    date = addDays(today, add);
    dayWord = true;
    s = s.replace(m[0], " ");
    if (m[1] === "tonight" && !c.clock) c.clock = { hour: 20, minute: 0, second: 0 };
  } else if (m = /\b(next|this)?\s*(sunday|sun|monday|mon|tuesday|tues|tue|wednesday|wed|thursday|thurs|thur|thu|friday|fri|saturday|sat)\b/.exec(s)) {
    const target = WEEKDAYS.findIndex((w) => w.startsWith(m[2].slice(0, 3)));
    let delta = (target - weekdayOf(today) + 7) % 7;
    if (m[1] === "next" && delta === 0) delta = 7;
    if (!m[1] && delta === 0) delta = 7;
    date = addDays(today, delta);
    dayWord = true;
    s = s.replace(m[0], " ");
  } else if (m = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/.exec(s)) {
    date = { year: +m[1], month: +m[2], day: +m[3] };
    s = s.replace(m[0], " ");
  } else if (m = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(s)) {
    let y = m[3] ? +m[3] : today.year;
    if (m[3] && m[3].length === 2) y += 2e3;
    date = { year: y, month: +m[1], day: +m[2] };
    s = s.replace(m[0], " ");
    if (!m[3] && !(validDate(y, date.month, date.day) && cmp(date, today) >= 0)) date.year += 1;
  } else if (m = new RegExp(`\\b(${MONTHS.join("|")})[a-z]*\\.?\\s+(\\d{1,2})(?:\\s+(\\d{4}))?\\b`).exec(s)) {
    date = { year: m[3] ? +m[3] : today.year, month: MONTHS.indexOf(m[1]) + 1, day: +m[2] };
    s = s.replace(m[0], " ");
    if (!m[3] && cmp(date, today) < 0) date.year += 1;
  } else if (m = new RegExp(`\\b(\\d{1,2})\\s+(${MONTHS.join("|")})[a-z]*\\.?(?:\\s+(\\d{4}))?\\b`).exec(s)) {
    date = { year: m[3] ? +m[3] : today.year, month: MONTHS.indexOf(m[2]) + 1, day: +m[1] };
    s = s.replace(m[0], " ");
    if (!m[3] && cmp(date, today) < 0) date.year += 1;
  }
  if (s.replace(/\s+/g, "") !== "") {
    return { ok: false, error: "Could not read “" + s.trim() + "”. Try “tomorrow 8pm”, “next friday 19:30 PST” or “dec 25 6pm”." };
  }
  if (!date && !c.clock) return { ok: false, error: "Add a date or a time." };
  if (!date) date = { year: today.year, month: today.month, day: today.day };
  if (!validDate(date.year, date.month, date.day)) return { ok: false, error: "That date does not exist." };
  const clock = c.clock ?? (dayWord ? { hour: today.hour, minute: today.minute, second: 0 } : { hour: 12, minute: 0, second: 0 });
  const wall = { ...date, ...clock };
  if (fixedOffset !== null) {
    const unix = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second) / 1e3 - fixedOffset * 60;
    return { ok: true, unix, status: "ok", alternatives: [], zoneLabel };
  }
  const r = resolveLocal(wall, zone);
  return { ok: true, unix: r.unix, status: r.status, alternatives: r.alternatives, zoneLabel };
}
function cmp(a, b) {
  return Date.UTC(a.year, a.month - 1, a.day) - Date.UTC(b.year, b.month - 1, b.day);
}
export {
  LOCALES,
  STYLES,
  STYLE_CODES,
  allZones,
  buildCode,
  canonicalZone,
  decodeStamp,
  detectZone,
  formatOffset,
  formatStamp,
  isValidZone,
  nextTransition,
  parseWhen,
  relativeText,
  resolveLocal,
  tzOffsetMinutes,
  understoodText,
  unixToLocalParts,
  zoneAbbr
};
