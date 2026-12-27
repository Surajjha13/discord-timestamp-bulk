import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from '../lib/bulk.js';
import { parseWhen, buildCode } from '../lib/timestamp.js';
const now = Date.UTC(2026, 11, 27, 12) / 1000;

test('time zones and daylight saving', () => {
  const summer = parseWhen('2027-03-20 6pm', { tz: 'America/New_York', now });
  assert.equal(summer.unix, Date.UTC(2027, 2, 20, 22) / 1000);
  assert.equal(buildCode(summer.unix, 'F'), `<t:${summer.unix}:F>`);
  assert.equal(parseWhen('2027-01-20 6pm', { tz: 'America/New_York', now }).unix, Date.UTC(2027, 0, 20, 23) / 1000);
  assert.equal(parseWhen('2027-03-14 2:30am', { tz: 'America/New_York', now }).status, 'gap');
});
test('lists with bars, tabs and commas', () => {
  const { rows } = run('Raid | saturday 8pm\nMovie\ttomorrow 21:30\nCup, mar 20 6pm\nPatch | jan 9 10am PST\nParty | whenever', { tz: 'UTC', style: 'F', now });
  const at = (...d) => `<t:${Date.UTC(...d) / 1000}:F>`;
  assert.deepEqual(rows.slice(0, 4).map((r) => r.cells[2]), [at(2027, 0, 2, 20), at(2026, 11, 28, 21, 30), at(2027, 2, 20, 18), at(2027, 0, 9, 18)]);
  assert.deepEqual(rows.slice(0, 3).map((r) => r.cells[0]), ['Raid', 'Movie', 'Cup']);
  assert.ok(rows[4].error);
});
test('a wrong zone is reported', () => assert.equal(run('x | 8pm', { tz: 'Mars/Base', now }).rows.length, 0));
