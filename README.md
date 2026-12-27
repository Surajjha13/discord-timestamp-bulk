# Discord timestamps for a whole schedule

Paste your event list as you would say it. Every line becomes a Discord code that shows each member their own local time.

**Use it here: https://surajjha13.github.io/discord-timestamp-bulk/**

It runs in the browser with no dependencies, no analytics and no server.

## Post the schedule

Copy message puts every event on its own line with both codes, ready to paste into a channel. Discord turns them into dates in each reader's time zone and language, and the countdown keeps itself up to date.

## Dates it understands

- today, tomorrow, saturday, next friday
- mar 20, 20 mar 2027, 2027-03-20, 3/20 (month first)
- 8pm, 8:30 pm, 20:30, noon, midnight

Check the "Read as" column before you post. When the clocks change, some times happen twice or not at all, and the result says so.

## Limits

IST is read as India and CST as US Central. Write a city zone such as Asia/Shanghai if you mean something else. A code is one fixed moment, so a weekly raid needs a new one each week.

For one date with a live preview of every style, use the [Discord timestamp generator](https://timestampgen.com/). The [format reference](https://timestampgen.com/discord-timestamp-format/) explains each letter.

## Data files

| File | Rows | What it holds |
|---|---:|---|
| `data/timestamp-styles` (`.csv`, `.json`) | 9 | The nine style letters with an example, and whether Discord documents them |
| `data/time-zone-offsets-2027` (`.csv`, `.json`) | 419 | UTC offset of every IANA zone in January and July 2027 |

## Use the code

Plain ES modules for browsers and Node 18+. `npm test` runs the tests.

```js
import { parseWhen, buildCode } from './lib/timestamp.js';

const when = parseWhen('2027-03-20 6pm', { tz: 'America/New_York', now: Date.now() / 1000 });
buildCode(when.unix, 'F'); // "<t:1805580000:F>"
```

## License

Code: [MIT](LICENSE). Data files in `data/`: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with credit to [TimestampGen](https://timestampgen.com/). Made by the author of [TimestampGen](https://timestampgen.com/).
