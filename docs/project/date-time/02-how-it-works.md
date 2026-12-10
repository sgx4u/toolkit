<div align="center">
<h1 align="center">⚙️ How @sgx4u/date-time Works ⚙️</h1>

<h3 align="center">The rules the package follows, and where each part lives.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_2/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 2 of 2" />
    <img src="https://img.shields.io/badge/DESIGN-7c3aed?style=for-the-badge&labelColor=353535" alt="Design" />
</p>
</div>

<br />

<h2 id="behaviour">🧭 How it behaves</h2>

- Invalid data returns `undefined` and `is*` returns `false`; a throw is reserved for programming mistakes such as an unknown unit or an unusable time zone.
- A function takes one value, or one flat object with options as fields; `createDateTime(config)` binds `timeZone`, `locale`, week rules, working days, business hours, `disambiguation`, `now` and holidays into every root function.
- Boundaries, cron and business hours stay right across clock changes (#152); the test suite runs in seven time zones.
- Seven subpaths keep rarely used parts out of the root bundle: recurrence, cron, natural-language, astronomy and the India, United States and United Kingdom holiday lists.

<br />

<h2 id="entry-points">📦 What you can import</h2>

| Import                                     | What is there                                                                                                             |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `@sgx4u/date-time`                         | dates, durations, intervals, business time, time zones, formatting and parsing, holidays and the `createDateTime` factory |
| `@sgx4u/date-time/recurrence`              | recurrence rules (RFC 5545 style): parse, describe, list occurrences                                                      |
| `@sgx4u/date-time/cron`                    | cron expressions: parse, describe, match, next and previous runs                                                          |
| `@sgx4u/date-time/natural-language`        | English date phrases: `parseNaturalDate`, `parseNaturalDateRange`, `findDatesInText`                                      |
| `@sgx4u/date-time/astronomy`               | sunrise, sunset and moon phase                                                                                            |
| `@sgx4u/date-time/holidays/india`          | Indian holiday rules and lists                                                                                            |
| `@sgx4u/date-time/holidays/united-states`  | United States holiday rules and lists                                                                                     |
| `@sgx4u/date-time/holidays/united-kingdom` | United Kingdom holiday rules and lists                                                                                    |

The full list of functions, with what each takes and returns, is in the package's [README](../../../packages/date-time/README.md) and `FUNCTIONS.md`. Every function also has its own short guide next to its code.

<br />

<h2 id="house-rules">🏠 The toolkit's house rules</h2>

- **Universal runtime.** The package avoids Node-only APIs unless it says otherwise, so it runs in browsers, Workers, Deno, Bun and Node.
- **Names.** An abbreviation is written as a word: `parseJson`, `isPan`, `baseUrl`.
- **Small root bundle.** Rarely used parts sit on subpaths, so a caller pays only for what they import.
- Its time-zone tests run through `pnpm --filter @sgx4u/date-time test:zones`, which CI runs as the `test-time-zones` job.

<br />

<p align="center">
    <a href="./01-what-it-is.md">← Previous: What it is</a>
    &nbsp;&middot;&nbsp;
    <a href="./README.md">↑ Contents</a>
</p>
