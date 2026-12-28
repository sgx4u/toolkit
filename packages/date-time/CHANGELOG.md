# @sgx4u/date-time

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release: 187 functions built on `Date` and `Intl`. The package ships ESM and CommonJS with types, has no dependencies and needs Node 22.12 or newer.
    - Dates and times: 177 functions for dates, durations, intervals, time zones, business time and opening hours, cron, recurrence rules, iCalendar files and English date phrases.
    - Holidays: 5 functions that work out holiday rules of your own, check a date and find Easter.
    - Sun and Moon: 5 functions for sunrise, sunset and twilight at a place, the position of the sun and the phases of the Moon.
    - Coming from `@sgx4u/date-time-toolkit`, these results differ:
        - There are no country holiday lists or rules, such as `indiaHolidays`. Pass your own rules to `getHolidaysInYear` or `getHoliday`, or your own dates to `isHoliday`.
        - `parseLocaleDate` returns `undefined` for a locale whose calendar is not Gregorian, unless the tag asks for that calendar, as in `th-TH-u-ca-gregory`.
        - `parseRecurrenceRule` refuses a `DTSTART` with both a `TZID` and a `Z`.
        - A cron day field that starts with `*`, such as `*/2`, no longer widens the other day field: a day must match both.
        - The fields of `HolidayRuleType` are read-only.
