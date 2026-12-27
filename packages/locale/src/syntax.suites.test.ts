import { describe, expect, it } from "vitest";
import { formatMessage, parseMessage } from "./index.js";

/**
 * Syntax, skeleton and plural cases ported as data from two projects.
 *
 * messageformat, the parser, number-skeleton and date-skeleton tests under
 * mf1/packages of https://github.com/messageformat/messageformat (MIT,
 * Copyright OpenJS Foundation and contributors, https://openjsf.org/).
 *
 * ICU4J, PluralFormatUnitTest.java of https://github.com/unicode-org/icu
 * (Unicode-3.0, Copyright (c) 2016 and later Unicode, Inc. and others).
 *
 * Both licences permit copying these cases when their copyright and permission
 * notices travel with them: permission is hereby granted, free of charge, to
 * any person obtaining a copy, to deal in it without restriction, provided
 * that the notices appear with it. It is provided "AS IS", without warranty of
 * any kind.
 *
 * The refused lists hold what upstream reads and this package does not, beside
 * what upstream refuses too.
 */

/** Stem, value and the text upstream expects. */
const numberCases: [string, number, string][] = [
    [".00", 42, "42.00"],
    ["scale/100", 42, "4,200"],
    ["percent scale/100", 42, "4,200%"],
    ["measure-unit/length-meter", 42, "42 m"],
    ["measure-unit/length-meter unit-width-full-name", 42, "42 meters"],
    ["currency/CAD", 42, "CA$42.00"],
    ["currency/CAD unit-width-narrow", 42, "$42.00"],
    ["compact-short", 42, "42"],
    ["compact-long", 42, "42"],
    ["compact-short currency/CAD", 42, "CA$42"],
    ["group-min2", 42, "42"],
    ["sign-always", 42, "+42"],
    ["sign-except-zero", 42, "+42"],
    ["sign-accounting currency/CAD", -42, "(CA$42.00)"],
    ["scientific", 4200, "4.2E3"],
    [".00+", 42, "42.00"],
    [".##", 42.1234, "42.12"],
    [".0#", 42, "42.0"],
    ["@@@", 42, "42.0"],
    ["@@@+", 42, "42.0"],
    ["@##", 42, "42"],
    ["@@#", 42, "42"],
    ["integer-width/+000", 42, "042"],
    ["scale/1E2", 42, "4,200"],
    ["scale/0.5", 42, "21"],
    ["precision-integer", 42.123, "42"],
    ["rounding-mode-up", 42, "42"],
];

const refusedNumberSkeletons: string[] = [
    "percent",
    "percent .00",
    "scientific/sign-always",
    "scientific/+ee",
    "scientific/+ee/sign-always",
    "precision-increment/0.05",
    "precision-increment/1",
    "precision-increment/10 scale/100",
    ".##/@@@@+",
    ".00/@##",
    "integer-width/##0",
    "integer-width/00",
    "integer-width/+",
    " ",
    "decimal-always",
    "latin",
    "numbering-system/thai",
    "measure-unit/length-meter per-measure-unit/duration-second",
    "/",
    "foo",
    "currency",
    "currency/EUR/CAD",
    "engineering/+ee/+ee/+ee",
    ".00/@@/@@",
    "notation-simple/foo",
];

/** Skeleton and the text for 2006-01-02 15:04:05.789 UTC. */
const dateCases: [string, string][] = [
    ["GGGGyMMMM", "January 2006 Anno Domini"],
    ["GGGGGyyMMMMM", "J 06 A"],
    ["GMMd", "01/2 AD"],
    ["Mk", "1, 15"],
    ["jms", "3:04:05 PM"],
    ["hamszzz", "3:04:05 PM UTC"],
    ["hamszzzz", "3:04:05 PM Coordinated Universal Time"],
];

const refusedDateSkeletons: string[] = [
    "GrMMMdd",
    "u..''LLLLLL'foo'''do",
    "DEHhX",
    "ccHv",
    "eeeeKVZ",
    "sSVVVV",
    "qwdA'",
    ".",
    // Past the longest form of its letter.
    "hzzzzz",
];

/** Message and the text it stands for. */
const textCases: [string, string][] = [
    ["This is a string", "This is a string"],
    ["'{'test", "{test"],
    ["test'}'", "test}"],
    ["'{test}'", "{test}"],
    ['This is a dbl quote: "', 'This is a dbl quote: "'],
    ["This is a single quote: '", "This is a single quote: '"],
    ["select select, ", "select select, "],
    ["select offset, offset:1 ", "select offset, offset:1 "],
    ["one other, =1 ", "one other, =1 "],
    ["A'a''a'A", "A'a'a'A"],
    ["A'{a''a}'A", "A{a'a}A"],
    ["A '#' A", "A '#' A"],
    ["A '|' A", "A '|' A"],
];

const readMessages: string[] = [
    "one {select} ",
    "one {plural} ",
    "{ \n  test  \n\n}",
    "{TEST, select, 0{a} other{b}}",
    "{NUM,plural,offset:4other{a}}",
    "{NUM, selectordinal, offset:1 one { 1 } other { 2 }}",
    "{ű　á}",
    "{0}",
    "{ var, date }",
    "{NUM, plural, offset:-4 other{a}}",
    "{NUM, plural, one { 1 } invalid { error } other { 2 }}",
];

const refusedMessages: string[] = [
    '<div class="test">content: {TEST}</div>',
    "{TEST, Select, a{a} other{b}}",
    "{TEST, select, =0{a} other{b}}",
    "{NUM, plural, =a{e1} other{2}}",
    "{NUM, plural, offset\n\t\r : \t\n\r4 other{a}}",
    "{NUM, plural, other{a} offset:4}",
    "{var,Select}",
    "{var,date,long,short}",
    "{foo, date, {bar}}",
    "{foo, bar}",
    "{foo",
    "{foo,",
    "{foo,bar",
    "{foo,bar,",
    "{foo, date, {bar{}}",
    "{NUM, select, offset:1 test { 1 } test2 { 2 }}",
    "{count, plural, one {car} other {cars}",
    "foo '#{' bar",
];

const refusedIcuPlurals: string[] = [
    "{n, plural, odd{foo}}",
    "{n, plural, *odd{foo} other{bar}}",
    "{n, plural, odd{foo},other{bar}}",
    "{n, plural, od d{foo} other{bar}}",
    "{n, plural, odd{foo}{foobar}other{foo}}",
    "{n, plural, offset:1..0 =0 {Foo} other {}}",
    "{n, plural, offset:1.0 other {Foo}}",
    "{n, plural, =0= {Foo} other {}}",
    "{n, plural, =0 {Foo} =0.0 {Bar} other {}}",
    "{n, plural, = {Foo} other {}}",
    "{n, plural, other{zz} other{yy}}",
];

/** Message, value of `n` and the text ICU4J expects. */
const icuPluralCases: [string, number, string][] = [
    [
        "{n, plural, offset:1 =0 {There are no widgets.} =1.0 {There is one widget.} =5 {Widgets, five (5-1=#) there be.} one {There is a bling widget and one other widget.} other {There is a bling widget and # other widgets.}}",
        0,
        "There are no widgets.",
    ],
    [
        "{n, plural, offset:1 =0 {There are no widgets.} =1.0 {There is one widget.} =5 {Widgets, five (5-1=#) there be.} one {There is a bling widget and one other widget.} other {There is a bling widget and # other widgets.}}",
        1,
        "There is one widget.",
    ],
    [
        "{n, plural, offset:1 =0 {There are no widgets.} =1.0 {There is one widget.} =5 {Widgets, five (5-1=#) there be.} one {There is a bling widget and one other widget.} other {There is a bling widget and # other widgets.}}",
        2,
        "There is a bling widget and one other widget.",
    ],
    [
        "{n, plural, offset:1 =0 {There are no widgets.} =1.0 {There is one widget.} =5 {Widgets, five (5-1=#) there be.} one {There is a bling widget and one other widget.} other {There is a bling widget and # other widgets.}}",
        3,
        "There is a bling widget and 2 other widgets.",
    ],
    [
        "{n, plural, offset:1 =0 {There are no widgets.} =1.0 {There is one widget.} =5 {Widgets, five (5-1=#) there be.} one {There is a bling widget and one other widget.} other {There is a bling widget and # other widgets.}}",
        4,
        "There is a bling widget and 3 other widgets.",
    ],
    [
        "{n, plural, offset:1 =0 {There are no widgets.} =1.0 {There is one widget.} =5 {Widgets, five (5-1=#) there be.} one {There is a bling widget and one other widget.} other {There is a bling widget and # other widgets.}}",
        5,
        "Widgets, five (5-1=4) there be.",
    ],
    [
        "{n, plural, offset:1 =0 {There are no widgets.} =1.0 {There is one widget.} =5 {Widgets, five (5-1=#) there be.} one {There is a bling widget and one other widget.} other {There is a bling widget and # other widgets.}}",
        6,
        "There is a bling widget and 5 other widgets.",
    ],
    [
        "{n, plural, offset:1 =0 {There are no widgets.} =1.0 {There is one widget.} =5 {Widgets, five (5-1=#) there be.} one {There is a bling widget and one other widget.} other {There is a bling widget and # other widgets.}}",
        7,
        "There is a bling widget and 6 other widgets.",
    ],
    [
        "{n, selectordinal, one{#st file}two{#nd file}few{#rd file}other{#th file}}",
        321,
        "321st file",
    ],
    [
        "{n, selectordinal, one{#st file}two{#nd file}few{#rd file}other{#th file}}",
        22,
        "22nd file",
    ],
    [
        "{n, selectordinal, one{#st file}two{#nd file}few{#rd file}other{#th file}}",
        3,
        "3rd file",
    ],
    [
        "{n, selectordinal, one{#st file}two{#nd file}few{#rd file}other{#th file}}",
        456,
        "456th file",
    ],
    [
        "{n, selectordinal, one{#st file}two{#nd file}few{#rd file}other{#th file}}",
        111,
        "111th file",
    ],
    ["{n, plural, one{one meter}other{# meters}}", 1, "one meter"],
    ["{n, plural, one{one meter}other{# meters}}", 1.5, "1.5 meters"],
    ["{n, plural, one{# foot}other{# feet}}", -3, "-3 feet"],
    ["{n, plural, other{# is odd or even.}}", 7, "7 is odd or even."],
];

/** Formats in English and UTC, with narrow spaces made plain. */
function format(message: string, values: Record<string, number> = {}): string {
    return formatMessage({
        message,
        locale: "en",
        values,
        timeZone: "UTC",
    }).replace(/\u202F/g, " ");
}

describe("messageformat skeleton cases", () => {
    it.each(numberCases)("number %j of %d", (stem, v, expected) => {
        expect(format(`{v, number, ::${stem}}`, { v })).toBe(expected);
    });

    it.each(refusedNumberSkeletons)(
        "refuses the number skeleton %j",
        (stem) => {
            expect(parseMessage(`{v, number, ::${stem}}`).success).toBe(false);
        },
    );

    it.each(dateCases)("date %j", (skeleton, expected) => {
        const d = Date.UTC(2006, 0, 2, 15, 4, 5, 789);

        expect(format(`{d, date, ::${skeleton}}`, { d })).toBe(expected);
    });

    it.each(refusedDateSkeletons)(
        "refuses the date skeleton %j",
        (skeleton) => {
            expect(parseMessage(`{d, date, ::${skeleton}}`).success).toBe(
                false,
            );
        },
    );
});

describe("messageformat parser cases", () => {
    it.each(textCases)("reads the text of %j", (message, expected) => {
        expect(format(message)).toBe(expected);
    });

    it.each(readMessages)("reads %j", (message) => {
        expect(parseMessage(message).success).toBe(true);
    });

    it.each(refusedMessages)("refuses %j", (message) => {
        expect(parseMessage(message).success).toBe(false);
    });
});

describe("ICU4J plural cases", () => {
    it.each(icuPluralCases)("%j with %d", (message, n, expected) => {
        expect(format(message, { n })).toBe(expected);
    });

    it.each(refusedIcuPlurals)("refuses %j", (message) => {
        expect(parseMessage(message).success).toBe(false);
    });
});
