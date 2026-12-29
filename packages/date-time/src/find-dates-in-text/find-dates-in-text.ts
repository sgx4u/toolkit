import type { FoundDateType } from "../types/natural-language.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { readNowInput } from "../utils/date-input.util.js";
import { findEnglishDates } from "../utils/natural-language.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { FindDatesInTextArgumentsType } from "./find-dates-in-text.type.js";

/**
 * Finds English date phrases in a longer text.
 *
 * The call takes the text itself or one arguments object. Unrecognized text
 * gives an empty array. A length with no direction, as in `twice a day` or
 * `it lasted 3 weeks`, is not a date, and a match never starts inside a
 * number, so `3.5 days ago` has none. A phrase must end at a word boundary,
 * so `nowhere` is not `now` and `next weekend` is not `next week`. A clock is
 * part of the match only when it is a time, as in `tomorrow at 5`, `tomorrow
 * 5pm`, or `at noon tomorrow`, so `tomorrow 2 apples` matches `tomorrow`. A
 * time with no day, such as `at 5pm` or `noon`, is today, and `at 5` alone is
 * not a time. A match never starts or ends with a space, and
 * `text.slice(index, index + match.text.length)` is the match text. A year
 * after a comma is kept, as in `Dec 25, 2027`. Each result carries the
 * matched text, its index, and the instant, and a range also carries `end`. A
 * match does not cross a full stop that a space or line break follows, or a
 * blank line, so `in March. 5 people` has none. The full stop of `a.m.`,
 * `p.m.`, `hr.`, `min.` or a short month or weekday name, as in `Dec. 25`,
 * does not end a match. A comma ends one after `next`, `last`, `this` or
 * `in`, and between a month and a day number, as in `In May, 5 people`. An
 * unusable `now` or `timeZone` gives `[]`. A date written as `YYYY-MM-DD` is
 * midnight in `timeZone`. In `America/New_York`, `2024-03-10` starts at
 * `2024-03-10T05:00:00.000Z` and `2024-03-11` starts at
 * `2024-03-11T04:00:00.000Z`. An ISO date-time such as `2026-02-05T10:00Z` is
 * not read. A word that is also a month name matches when a number stands
 * before or after it, so `I may 5 times` finds `may 5`. A day range whose end
 * is not a real day finds nothing, and neither does a day after a length that
 * is not read, as in `a few weeks from tomorrow`. A range may have a hyphen
 * or an en dash, not an em dash, and the days may come before the month, as
 * in `3-5 March`. A weekday before a date is part of its match, as in
 * `Friday, 15 March 2030`, and `5th of March` is read. A match is left out
 * when the words around it belong to a longer phrase that is not read,
 * because the match alone would name another date or time: `Friday week`,
 * `Monday this week`, `the last Friday in March`, `Friday the 13th`, `5pm on
 * the 3rd`, `12/25 at 5pm`, `Tue 5pm`, `Mondays at 5pm`, `last night at 9pm`,
 * `every day at 9am`, `every other Monday`, `weekly on Friday`, `tomorrow at
 * 3 in the afternoon`, `half past 5pm`, `in an hour and a half`, `Monday to
 * Friday` or `between March 3 and 5`. `since` before a weekday, a month and
 * day without a year, or a time means the last one, so a match after `now` is
 * left out there. Words that leave the date and time as they are do not, so
 * `tomorrow morning` finds `tomorrow`. The words are checked against a list
 * of English forms, not understood in general. Time zone names are not read:
 * `5pm EST` is 5pm in `timeZone`, and `5pm EST tomorrow` finds nothing. A
 * match with an offset after it, as in `5pm UTC+2`, is left out. A short
 * weekday is read before a date and after `next`, `last`, `this` or `on`, as
 * in `on Fri`. There `sat` and `sun` need a capital letter, because they are
 * also ordinary words. Nothing throws, no input is mutated, and the returned
 * dates are new. A date on a day the zone skipped whole, such as 2011-12-30
 * in `Pacific/Apia`, written out in the text is not found.
 *
 * @returns The matches in the order they appear, or `[]` when none are
 * found or an option cannot be used.
 * @decision A day that repeats, such as `every other Monday`, and `since Monday` when the match would be after `now` are left out, because one date is a wrong answer for both.
 * @example
 * findDatesInText({
 *   text: "See you tomorrow",
 *   now: "2026-11-26T12:00:00Z",
 *   timeZone: "UTC",
 * })[0]?.text // "tomorrow"
 * findDatesInText({
 *   text: "See you tomorrow",
 *   now: "2026-11-26T12:00:00Z",
 *   timeZone: "UTC",
 * })[0]?.index // 8
 * findDatesInText({
 *   text: "See you tomorrow",
 *   now: "2026-11-26T12:00:00Z",
 *   timeZone: "UTC",
 * })[0]?.start.toISOString() // "2026-11-27T00:00:00.000Z"
 * findDatesInText({
 *   text: "Dec 25",
 *   now: "2026-12-26T00:00:00Z",
 *   timeZone: "UTC",
 * })[0]?.start.toISOString() // "2027-12-25T00:00:00.000Z"
 * findDatesInText({
 *   text: "Dec 25",
 *   now: "2026-12-26T00:00:00Z",
 *   timeZone: "UTC",
 *   preferFuture: false,
 * })[0]?.start.toISOString() // "2026-12-25T00:00:00.000Z"
 * @see {@link parseNaturalDate} Parses one English date phrase.
 * @see {@link parseNaturalDateRange} Parses one English range.
 */
export function findDatesInText(
    input: string | FindDatesInTextArgumentsType,
): FoundDateType[] {
    const {
        text,
        now,
        timeZone,
        preferFuture = true,
    }: FindDatesInTextArgumentsType = isArgumentsObject(input)
        ? input
        : { text: input };

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return [];

    const nowInstant = readNowInput({ now, timeZone: zone })?.getTime();
    if (nowInstant === undefined) return [];

    return findEnglishDates({
        text,
        now: nowInstant,
        timeZone: zone,
        preferFuture,
    });
}
