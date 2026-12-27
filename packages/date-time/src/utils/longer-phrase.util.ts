import { longMonthNames, longWeekdayNames } from "./english-names.util.js";

const weekdays = /* @__PURE__ */ (() => longWeekdayNames.join("|"))();
const months = /* @__PURE__ */ (() => longMonthNames.join("|"))();
const shortMonths = /* @__PURE__ */ (() =>
    longMonthNames.map((name) => name.slice(0, 3)).join("|"))();
const shortWeekdays = "mon|tues?|weds?|thu(?:rs?)?|fri|sat|sun";

/** A match that writes its month. */
const namesMonth = /* @__PURE__ */ (() =>
    new RegExp(`\\b(?:${months}|${shortMonths}|sept)\\b|\\d{4}-\\d`, "i"))();

/** A month, where `may` and a short name need a day number after them. */
const month = /* @__PURE__ */ (() =>
    `(?:(?!may\\b)(?:${months})\\b|(?:may|sept?|${shortMonths})(?=\\s+(?:the\\s+)?\\d))`)();
/** A month and a day number, in either order. */
const monthDay = /* @__PURE__ */ (() =>
    `(?:(?:${months}|${shortMonths}|sept)\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${months}|${shortMonths}|sept))\\b`)();
/** A day in figures, `12/25`, `12/25/2026` or `25.12.2026`, or a month with its year. None of them is read. */
const unreadDate = /* @__PURE__ */ (() =>
    String.raw`(?:(?<![\w./])(?!24/7\b)(?:\d{1,2}/\d{1,2}(?:/\d{2,4})?|\d{1,2}\.\d{1,2}\.\d{2,4}|\d{1,2}-\d{1,2}-\d{2,4}|\d{4}[/.-]\d{1,2}[/.-]\d{1,2})(?![\w/])|\b(?:${months}|${shortMonths}|sept)\.?,?\s+\d{4}\b)`)();
const ordinal = /* @__PURE__ */ (() => String.raw`\d{1,2}(?:st|nd|rd|th)\b`)();
const holiday = /* @__PURE__ */ (() =>
    String.raw`(?:christmas|easter|thanksgiving|halloween|boxing day|new year(?:['’]s)?)`)();
const dayPart = "(?:morning|afternoon|evening|night|lunchtime)";
const countWord =
    "(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)";
const count = /* @__PURE__ */ (() => String.raw`(?:\d+|an?|${countWord})`)();
const rangeWord = /* @__PURE__ */ (() =>
    String.raw`(?:to|until|till|through|thru|-|–)`)();

/** Words after an ordinal that show it counts something other than a day. */
const notADay = /* @__PURE__ */ (() =>
    `(?!\\s+(?:floor|thing|place|time|quarter|round|edition|birthday|anniversary)\\b|\\s+(?:of\\s+)?${month})`)();

/** A day part between a phrase and the words that go on with it. */
const dayPartAfter = /* @__PURE__ */ (() =>
    new RegExp(`^\\s+(?:(?:in the|on the|at)\\s+)?${dayPart}\\b`, "i"))();
const dayPartBefore = /* @__PURE__ */ (() =>
    new RegExp(
        `\\b(?:(?:in the|on the|at|the)\\s+)?${dayPart}(?:\\s+of)?\\s+$`,
        "i",
    ))();

/** `UTC+2` or `GMT-05:30`, and not `UTC-6pm`, where a range goes on. */
const namedOffset = /* @__PURE__ */ (() =>
    String.raw`(?:utc|gmt)\s?[+\-−–]\d{1,2}(?::?[0-5]\d)?(?!\d|:\d|\s?[ap]\.?m)`)();

/** Words after a match that move it to another date. */
const qualifiersAfter = /* @__PURE__ */ (() =>
    anyOf([
        // `Friday week`, `the Sunday after next`, `Friday next week`.
        String.raw`^\s+(?:week|fortnight)(?![\w-])`,
        String.raw`^\s+(?:after\s+next|before\s+last)\b`,
        String.raw`^\s+(?:next|last)\s+(?:week|month|year)\b`,
        String.raw`^\s+just\s+(?:gone|past)\b`,
        String.raw`^,?\s+the\s+(?:week|month)\s+(?:after|before|following)\b`,
        // `Friday of next week`, `the last Friday in March`, `Monday in 2 weeks`.
        `^\\s+of\\s+(?:(?:the\\s+)?(?:\\S+\\s+)?(?:week|month|quarter|year)\\b|(?:next|this|last|\\d{4}|${months}|${holiday})\\b)`,
        `^\\s+in\\s+(?:the\\s+)?(?:${month}|\\d{4}\\b|(?:next|this|last)\\s+(?:week|month|quarter|year)\\b)`,
        String.raw`^\s+in\s+may\b(?!\s+(?:be|not|have|also)\b)`,
        String.raw`^\s+in\s+${count}\s+(?:week|fortnight|month)s?\b(?!\s+ago)`,
        // `Friday the 13th`, `next month on the 3rd`, `Monday to the 13th`.
        `^,?\\s+(?:on\\s+)?(?:the\\s+)?${ordinal}${notADay}`,
        `^\\s*${rangeWord}\\s*(?:the\\s+)?${ordinal}${notADay}`,
        // `Jan 3 to 12/25`.
        `^\\s*${rangeWord}\\s*${unreadDate}`,
        // `5pm UTC+2`, `5pm (GMT-5)`, `5pm +02:00` or `17:00 -0500`.
        String.raw`^(?:[\s,]*\(?${namedOffset}|\s*\(?(?:\+(?:[01]\d:|0\d)|-0\d)[0-5]\d(?![\d:]))`,
        // `tomorrow until the end of the month`.
        `^\\s+(?:until|till|through|thru)\\s+(?:the\\s+)?(?:(?:end|start|middle|beginning)\\s+of\\b|(?:next|this|last)\\s+(?:week|month|year)\\b|${holiday}\\b)`,
    ]))();

/** Words before a match that move it to another date. */
const qualifiersBefore = /* @__PURE__ */ (() =>
    anyOf([
        // `a week on Monday`, `two weeks ago on Friday`.
        String.raw`\b(?:(?:next|last)\s+|${count}\s+)(?:week|fortnight)s?\s+(?:on\s+)?$`,
        String.raw`\b(?:ago|from now)\s+(?:on\s+)?$`,
        // `a year and a day from today`, seen from `a day`.
        String.raw`\b${count}\s+(?:day|week|month|year)s?\s+and\s+$`,
        // `the 13th at 5pm`, `the 3rd to Friday`.
        `\\b${ordinal}[\\s,]+(?:(?:of|at|on|${rangeWord})\\s+)?(?:the\\s+)?$`,
        // `from 12/25 to Jan 3`.
        `${unreadDate}\\s*${rangeWord}\\s*$`,
        // `5 minutes before midnight tonight`.
        String.raw`\b(?:minutes?|hours?|half|quarter)\s+(?:after|before|past|to)\s+(?:noon|midnight)\s+$`,
        // `between March 3 and 5`, from either side.
        String.raw`\bbetween\s+(?:\S+\s+){1,4}?and\s+$`,
    ]))();

/** A clock that is not read, after a day: `at five`, `at 1700` or `@ 5`. */
const unreadClockAfter = /* @__PURE__ */ (() =>
    new RegExp(
        String.raw`^\s+(?:@\s*\d|at\s+(?:(?:about|around|approximately|roughly)\s+\d|\d{4}\b|\d{1,2}h\b|${countWord}\b(?!\s+(?:point|time|of)\b)))`,
        "i",
    ))();

/** A bare hour after a day part, as in `tomorrow night at 8`. */
const bareHourAfter = /^\s+at\s+\d{1,2}(?::\d\d)?\b(?!:|\s?[ap]\.?m)/i;

/** `half`, before `a year ago`, or `a quarter of`, before `an hour ago`. */
const fractionBefore = /\b(?:half|quarter\s+of)\s+$/i;

/** The rest of a day range after a month and day: `through 5` or `or 4`. */
const dayAfterMonthDay = /* @__PURE__ */ (() =>
    new RegExp(
        `^\\s+(?:through|thru|or)\\s+\\d{1,2}\\b(?!:|\\s?[ap]\\.?m|\\s+${month})`,
        "i",
    ))();

/** A year that the match does not hold: the day is not in it, or it is not read. */
const yearAfter = /^,?\s+(?:\d{4}|['’]\d\d|(?:next|last)\s+year)\b/i;

/**
 * `Monday this week`, `May 3 this year` or `Friday the following week`. The
 * day alone would be read as the next one.
 */
const namedPeriod = "(?:this(?:\\s+coming)?|the\\s+(?:coming|following))\\s+";
const namedPeriodAfter = /* @__PURE__ */ (() =>
    new RegExp(`^,?\\s+${namedPeriod}(?:week|month|year)\\b`, "i"))();
/** `this week Monday`, seen from the day. */
const namedWeekBefore = /* @__PURE__ */ (() =>
    new RegExp(`\\b${namedPeriod}week,?\\s+(?:on\\s+)?$`, "i"))();

/** The rest of a length: `in an hour and a half` or `in 2 hours plus 30 minutes`. */
const lengthEnd = /\b(?:minute|min|hour|hr|day|week|month|year)s?$/i;
const lengthGoesOn = /* @__PURE__ */ (() =>
    new RegExp(
        `^\\s+(?:and\\s+(?:a\\s+)?(?:half|quarter)(?![\\w-])|plus\\s+${count}\\b)`,
        "i",
    ))();
/** Minutes with no unit: `in 1 hour and 30` or `in 2 hours 15`. */
const hourEnd = /\b(?:hour|hr)s?$/i;
const bareMinutesAfter = /^\s+(?:and\s+)?\d{1,2}\s*(?:[.,;!?)]|$)/i;

/** The first day of `between Monday and Friday`. */
const betweenBefore = /\bbetween\s+$/i;
const andAfter = /^\s+and\b/i;

/** `the morning after Friday` or `the weekend before Dec 25`. */
const countedFrom = /* @__PURE__ */ (() =>
    new RegExp(
        `\\b(?:${weekdays}|${dayPart}|day|week|weekend|fortnight|month|year)s?\\s+(?:after|before|following|preceding)\\s+(?:the\\s+)?$`,
        "i",
    ))();

/** `the first Friday`, `the following Monday` or `the week of March 3`. */
const dayQualifierBefore =
    /\b(?:(?:first|second|third|fourth|fifth|final|following|previous|preceding)(?:\s+to)?\s+|(?:week|weekend)\s+of\s+(?:the\s+)?)$/i;

/** `end of …`, `mid …`, `later …` or `1st of …` before a period. */
const periodQualifierBefore = /* @__PURE__ */ (() =>
    new RegExp(
        `\\b(?:(?:mid|early|late|later|earlier|this time|first thing)[\\s-]+|(?:end|start|beginning|middle|rest|remainder|half|part|days?|week|first|second|third|fourth|fifth|last|${ordinal}|${weekdays})\\s+of\\s+(?:the\\s+)?)$`,
        "i",
    ))();

/** `Monday next week`, `March next year` or `March 2, next year`, seen from the period. */
const dayBeforePeriod = /* @__PURE__ */ (() =>
    new RegExp(
        `\\b(?:(?:${weekdays})\\s+|(?:${monthDay}|${holiday}(?:\\s+(?:day|eve))?)(?:,|\\s+of)?\\s+|(?!may\\b)(?:${months}|${shortMonths}|sept)\\.?\\s+)$`,
        "i",
    ))();

/** `next week Monday` or `in 2 weeks on Friday`. */
const dayAfterPeriod = /* @__PURE__ */ (() =>
    new RegExp(
        `^,?\\s+(?:on\\s+)?(?:the\\s+)?(?:${weekdays}|${holiday})\\b`,
        "i",
    ))();

/** A phrase that names a week, month or year, not a day. */
const periodPhrase = /* @__PURE__ */ (() =>
    new RegExp(
        `^(?:(?:this|next|last) (?:week|weekend|month|quarter|year)\\b|(?:in )?${count} (?:week|month|year)s?\\b)`,
        "i",
    ))();

const weekdayWord = /* @__PURE__ */ (() =>
    new RegExp(`\\b(?:${weekdays}|${shortWeekdays})\\b`, "i"))();

/** `the Friday after Christmas`, where `the` picks one of many. */
const afterAfterThe = /^\s+(?:after|before|following)\b/i;

/** `Friday after Christmas`, and not `Friday after lunch`. */
const afterNamedDay = /* @__PURE__ */ (() =>
    new RegExp(
        `^\\s+(?:after|before|following)\\s+(?:the\\s+)?(?:(?:next|last)\\b|${holiday}|${month}|${ordinal}|(?:${weekdays})\\b)`,
        "i",
    ))();

/** `Jan 3 to 12`, where the text goes on as `12/25`. */
const endsRangeInNumber = /* @__PURE__ */ (() =>
    new RegExp(`${rangeWord}\\s*\\d{1,2}$`, "i"))();

/** `Friday 12/25`, or `12/25, Friday`. */
const unreadDateAfter = /* @__PURE__ */ (() =>
    new RegExp(`^[\\s,(]+(?:(?:on|the)\\s+)?${unreadDate}`, "i"))();
const unreadDateBefore = /* @__PURE__ */ (() =>
    new RegExp(`${unreadDate}[\\s,(]+(?:on\\s+)?$`, "i"))();

/** `Friday last.`, which is a Friday in the past. */
const trailingDirection = /^\s+(?:last|next)(?=\s*(?:[.,;!?)]|$))/i;

/** A day such as `12.03`, which is a date only after `on`. */
const dottedDay = /* @__PURE__ */ (() =>
    String.raw`(?<=\bon\s+)\d{1,2}\.(?:0\d|1[0-2])(?![\w.])`)();

/** A clock with no day. */
const clock = /* @__PURE__ */ (() =>
    String.raw`(?:noon|midnight|\d{1,2}(?::\d\d)?(?:\s?[ap]\.?m\.?)?)`)();
const clockOnly = /* @__PURE__ */ (() =>
    new RegExp(
        `^(?:(?:at|from)\\s+)?${clock}(?:\\s*${rangeWord}\\s*${clock})?$`,
        "i",
    ))();

/** Words after a clock, or before its day, that are not read: `3pm EST tomorrow` or `3pm this coming Friday`. */
const unreadClockWord = /* @__PURE__ */ (() =>
    `(?:${namedOffset}|utc|gmt|bst|ist|jst|sgt|ces?t|aes?t|aedt|[ecmp][sd]?t|sharp|this|that|coming|every|each)`)();

/** Words that may stand between a clock and the day it is on. */
const clockLink = /* @__PURE__ */ (() =>
    String.raw`(?:(?:in|on|at|by|the|of|around|about|before|after|from|following|approximately|roughly|${unreadClockWord}|${dayPart})\b[\s,)]*|@\s*)*`)();
const onlyClockLinks = /* @__PURE__ */ (() =>
    new RegExp(`^[\\s,(]*${clockLink}$`, "i"))();

/**
 * A day named with no weekday or date, beside a clock: `last night`, `every
 * day`, `the day before`, `day 2` or `daily`.
 */
const otherDay = /* @__PURE__ */ (() =>
    String.raw`(?:(?:(?:later|earlier)\s+)?(?:last|next|previous|following|preceding|other|same|that|first|second|third|final|${ordinal}|every|each|any|one|some|most|(?:once|twice|times)\s+(?:a|per))\s+(?:day|${dayPart})s?|(?:the|an?|${count})\s+(?:day|${dayPart})s?\s+(?:before|after|earlier|later|ago)|(?:(?:an?\s+)?(?:few|several|couple(?:\s+of)?)\s+)?(?:days|${dayPart}s)(?:\s+(?:earlier|later|ago))?|day\s+(?:\d+|${countWord})|daily|nightly|overnight|weekly|monthly|week(?:day|night)s?)`)();

/** A day that is not part of the match, before a clock: `the 3rd at 5pm` or `Feb 30 at 5pm`. */
const dayBeforeClock = /* @__PURE__ */ (() =>
    new RegExp(
        `(?:${unreadDate}|${dottedDay}|\\b(?:(?:${weekdays})s?|${month}|${monthDay}(?:,?\\s+\\d{4})?|${ordinal}|${holiday}(?:\\s+(?:day|eve))?|week|weekends?|fortnight|month|${otherDay}))[\\s,)]*${clockLink}$`,
        "i",
    ))();

/** Words that may stand between a clock and a day after it. */
const dayAfterLink = /* @__PURE__ */ (() =>
    String.raw`^[\s,(]*(?:(?:on|of|the|in|next|last|following|by|before|after|${unreadClockWord})\b[\s,)]+)*`)();

/** A day that is not part of the match, after a clock: `5pm on the 3rd`. */
const dayAfterClock = /* @__PURE__ */ (() =>
    new RegExp(
        `${dayAfterLink}(?:${unreadDate}|${dottedDay}|${monthDay}|(?:(?:${count}\\s+)?(?:${weekdays})s?|${holiday}|${otherDay}|day|week|fortnight|weekends?|month)\\b|${month}|${ordinal}${notADay}|(?:end|start|beginning|middle)\\s+of\\b|day\\s+(?:after|before)\\b|${count}\\s+(?:week|fortnight|month)s?\\b)`,
        "i",
    ))();

/** A short weekday, which is not read on its own, beside a clock: `Tue 5pm` or `5pm Tue`. */
const shortDayBeforeClock = /* @__PURE__ */ (() =>
    new RegExp(`\\b(${shortWeekdays})\\b[\\s,.)]*${clockLink}$`, "i"))();
const shortDayAfterClock = /* @__PURE__ */ (() =>
    new RegExp(`${dayAfterLink}(${shortWeekdays})\\b`, "i"))();

/** `half past`, before the hour that it moves. */
const minutesBefore =
    /\b(?:half|quarter|\d{1,2}|five|ten|twenty(?:[\s-]five)?)(?:\s+minutes?)?\s+(?:past|to|til|till|of)\s+$/i;

/** The written hour of a clock that has no am or pm. */
const bareHour =
    /(?:\bat\s+(\d{1,2})(?::\d\d)?|(?<![\d:])(\d{1,2}):\d\d)(?!\d|:|\s?[ap]\.?m)/i;

/** `5 past 4` or `5 thirty`, read from the `5`. */
const minutesAfter =
    /^\s*(?:(?:minutes?\s+)?(?:past|to)\s+(?:\d|noon\b|midnight\b|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b)|(?:fifteen|thirty|forty)\b)/i;

/** `3 in the afternoon` or `3 o'clock pm`, after a bare hour. */
const laterHalfAfter =
    /^[\s,]*(?:o['’]?clock[\s,]*)?(?:(?:(?:in the|on the|this|that|at)\s+)?(afternoon|evening|night|tonight)\b|p\.?m\b)/i;
const laterHalfBefore = /\b(afternoon|evening|night)\s+(?:(?:on|of)\s+)?$/i;

/** Words that make a day repeat: `every Monday`, `weekly on Friday` or `every week on Friday`. */
const repeatWord =
    "(?:daily|(?:bi-?)?weekly|fortnightly|(?:bi-?)?monthly|quarterly|yearly|annually)";
const repeatPeriod =
    "(?:every|each)\\s+(?:\\S+\\s+)?(?:day|week|fortnight|month|quarter|year)s?";
const everyBefore =
    /\b(?:every|each|any|alternate)\s+(?:(?:other|single)\s+)?$/i;
const repeatBefore = /* @__PURE__ */ (() =>
    new RegExp(
        `\\b(?:${repeatWord}|${repeatPeriod})(?:,?\\s+on(?:\\s+the)?)?\\s+$`,
        "i",
    ))();
/** `March 3 every year`, `Friday weekly` or `Monday mornings`, and not `the Friday weekly report`. */
const repeatAfter = /* @__PURE__ */ (() =>
    new RegExp(
        `^(?:,?\\s+${repeatPeriod}\\b|\\s+annually\\b|\\s+${repeatWord}(?=\\s*(?:[.,;!?)]|$|(?:at|from|until)\\b))|\\s+${dayPart}s\\b)`,
        "i",
    ))();
/** `every Monday, Wednesday and Friday`, between two of its days. */
const listLink = /^\s*(?:,|&|(?:,\s*)?(?:and|or)\b)\s*$/i;

/** `since`, before a day or time. */
const sinceBefore = /\bsince\s+(?:(?:about|around|early|late|on|the)\s+)*$/i;

/** Whether a match is a day that the words around it repeat, so it is not one date. */
export function isRepeatedDay({
    match,
    before,
    after,
}: {
    match: string;
    before: string;
    after: string;
}): boolean {
    return (
        everyBefore.test(before) ||
        (namesDay(match) &&
            (repeatBefore.test(before.replace(dayPartBefore, "")) ||
                repeatAfter.test(after)))
    );
}

/** Whether a match goes on with a list of repeated days. */
export function continuesDayList({
    gap,
    match,
}: {
    gap: string;
    match: string;
}): boolean {
    return listLink.test(gap) && namesDay(match);
}

/**
 * Whether `since` stands before a day or time that does not say which one it
 * is, such as `Monday`, `March 3` or `5pm`. It is then the last one, and a
 * match after now is another day.
 */
export function isSinceOpenDay({
    match,
    before,
}: {
    match: string;
    before: string;
}): boolean {
    return (
        sinceBefore.test(before) &&
        (isClockOnly(match) ||
            (namesDay(match) && !/\d{4}|\b(?:next|this)\b/i.test(match)))
    );
}

/** Whether a match names a weekday or a month. */
function namesDay(match: string): boolean {
    return weekdayWord.test(match) || namesMonth.test(match);
}

/** Whether a match is a clock with no day, so that it is read as today. */
export function isClockOnly(match: string): boolean {
    return clockOnly.test(match);
}

/** Whether only words such as `on` or `evening` stand between two matches. */
export function linksClockToDay(gap: string): boolean {
    return onlyClockLinks.test(gap);
}

/** Only a range word, after the day part of the first day. */
const onlyRangeWord = /* @__PURE__ */ (() =>
    new RegExp(
        `^\\s*(?:${dayPart}\\s*)?(to\\b|until\\b|till\\b|through\\b|thru\\b|-|–)\\s*$`,
        "i",
    ))();

/**
 * Whether two matches are the ends of a range that is not read, so that
 * neither is a date of its own. `to` between two dates with a month, as in
 * `March 14 to 16 April`, keeps both.
 */
export function joinsRangeEnds({
    first,
    gap,
    second,
}: {
    first: string;
    gap: string;
    second: string;
}): boolean {
    const word = onlyRangeWord.exec(gap)?.[1]?.toLowerCase();
    if (word === undefined) return false;

    return (
        word !== "to" ||
        [first, second].some((match) => !namesMonth.test(match))
    );
}

/**
 * Whether the words around a match belong to a longer date phrase that is not
 * read, so the match alone would be another date or time.
 *
 * `before` and `after` are the words of the same sentence that no other match
 * holds.
 */
export function isPartOfLongerPhrase({
    match,
    before,
    after,
}: {
    match: string;
    before: string;
    after: string;
}): boolean {
    const phrase = match.replace(/[\s,.]+/g, " ");
    const isPeriod = periodPhrase.test(phrase);
    const isWeekday = weekdayWord.test(phrase);
    const next = after.replace(dayPartAfter, "");
    const previous = before.replace(dayPartBefore, "");

    return (
        countedFrom.test(before) ||
        (endsRangeInNumber.test(phrase) && /^\/\d/.test(after)) ||
        qualifiersBefore.test(previous) ||
        qualifiersAfter.test(next) ||
        (betweenBefore.test(previous) && andAfter.test(next)) ||
        (isPeriod
            ? periodQualifierBefore.test(previous) ||
              dayBeforePeriod.test(previous) ||
              dayAfterPeriod.test(next)
            : dayQualifierBefore.test(previous)) ||
        (namesMonth.test(phrase) &&
            (dayAfterMonthDay.test(next) ||
                (!/\d{4}/.test(phrase) && yearAfter.test(next)))) ||
        ((isWeekday || namesMonth.test(phrase)) &&
            !/\d{4}/.test(phrase) &&
            namedPeriodAfter.test(next)) ||
        (isWeekday &&
            (namedWeekBefore.test(previous) ||
                (/\b(?:the|a)\s+$/i.test(previous) &&
                    afterAfterThe.test(next)) ||
                afterNamedDay.test(next) ||
                unreadDateAfter.test(next) ||
                unreadDateBefore.test(previous) ||
                trailingDirection.test(next))) ||
        (clockOnly.test(match)
            ? dayBeforeClock.test(before) ||
              dayAfterClock.test(after) ||
              namesShortWeekday(shortDayBeforeClock.exec(before)) ||
              namesShortWeekday(shortDayAfterClock.exec(after))
            : unreadClockAfter.test(next) ||
              (dayPartAfter.test(after) && bareHourAfter.test(next))) ||
        (/^an?\b/i.test(match) && fractionBefore.test(before)) ||
        (lengthEnd.test(match) && lengthGoesOn.test(after)) ||
        (hourEnd.test(match) && bareMinutesAfter.test(after)) ||
        // `1 1/2 days ago`, seen from `2 days ago`.
        (/^\d/.test(match) && /\d\/$/.test(before)) ||
        (/^(?:at |from )?(?:\d|noon|midnight)/i.test(match) &&
            minutesBefore.test(before)) ||
        changesHour({ match, before, after })
    );
}

/** Whether the word found is a weekday. `sat` and `sun` in small letters are ordinary words. */
function namesShortWeekday(found: RegExpExecArray | null): boolean {
    return found !== null && !/^(?:sat|sun)$/.test(found[1] as string);
}

/** Whether the words around a bare hour change the time that it names. */
function changesHour({
    match,
    before,
    after,
}: {
    match: string;
    before: string;
    after: string;
}): boolean {
    const found = bareHour.exec(match);
    // `tonight` already puts the hour in the evening.
    if (found === null || /\btonight\b/i.test(match)) return false;

    const hour = Number(found[1] ?? found[2]);
    if (match.endsWith(found[0]) && minutesAfter.test(after)) return true;

    const half = laterHalfAfter.exec(after) ?? laterHalfBefore.exec(before);
    if (half === null) return false;

    return hour < 12 || (hour === 12 && half[1]?.toLowerCase() === "night");
}

/** One expression that matches any of `sources`, without case. */
function anyOf(sources: string[]): RegExp {
    return new RegExp(sources.join("|"), "i");
}
