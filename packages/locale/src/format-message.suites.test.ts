import { describe, expect, it } from "vitest";
import { formatMessage, formatMessageParts } from "./index.js";
import type { MessageValueType } from "./index.js";

/**
 * Formatting cases ported as data from three projects.
 *
 * FormatJS, packages/intl-messageformat/tests/index.test.ts of
 * https://github.com/formatjs/formatjs (MIT: the package keeps its original
 * "Copyright (c) 2011-2013, Yahoo! Inc. All rights reserved. Copyrights
 * licensed under the New BSD License" notice, and the repository is MIT,
 * Copyright (c) 2019 FormatJS).
 *
 * messageformat, mf1/packages/core/src/messages.test.ts of
 * https://github.com/messageformat/messageformat (MIT, Copyright OpenJS
 * Foundation and contributors, https://openjsf.org/).
 *
 * ICU4J, MessageRegressionTest.java and PluralFormatUnitTest.java of
 * https://github.com/unicode-org/icu (Unicode-3.0, Copyright (c) 2016 and
 * later Unicode, Inc. and others).
 *
 * The MIT and Unicode-3.0 licences permit copying these cases when their
 * copyright and permission notices travel with them; the software is provided
 * "AS IS", without warranty of any kind.
 *
 * A value written as "big:5" is the bigint 5.
 */

/** Name, locale, message, values and the text they give. */
type CaseType = [string, string, string, Record<string, unknown>, string];

const formatJsCases: CaseType[] = [
    [
        "apostrophes a''''{x}",
        "en",
        "a''''{x}",
        { x: "X", y: "Y", n: 2 },
        "a''X",
    ],
    [
        "apostrophes '{a''''b}'",
        "en",
        "'{a''''b}'",
        { x: "X", y: "Y", n: 2 },
        "{a''b}",
    ],
    ["apostrophes {x}''{y}", "en", "{x}''{y}", { x: "X", y: "Y", n: 2 }, "X'Y"],
    [
        "apostrophes {n, plural, other {a''}}",
        "en",
        "{n, plural, other {a''}}",
        { x: "X", y: "Y", n: 2 },
        "a'",
    ],
    [
        "unit/fluid-ounce",
        "en",
        "{n, number, ::unit/fluid-ounce}",
        { n: 5 },
        "5 fl oz",
    ],
    [
        "unit/kilometer-per-hour",
        "en",
        "{n, number, ::unit/kilometer-per-hour}",
        { n: 5 },
        "5 km/h",
    ],
    [
        "unit/meter-per-second",
        "en",
        "{n, number, ::unit/meter-per-second}",
        { n: 5 },
        "5 m/s",
    ],
    [
        "measure-unit/volume-fluid-ounce",
        "en",
        "{n, number, ::measure-unit/volume-fluid-ounce}",
        { n: 5 },
        "5 fl oz",
    ],
    [
        "@ before an argument",
        "en",
        "hi @{there}",
        { there: "2008" },
        "hi @2008",
    ],
    [
        "zero value",
        "en",
        "I am {age} years old.",
        { age: 0 },
        "I am 0 years old.",
    ],
    [
        "ar 0",
        "ar",
        "I have {n, plural,zero {zero points}one {a point}two {two points}few {a few points}many {lots of points}other {some other amount of points}}.",
        { n: 0 },
        "I have zero points.",
    ],
    [
        "ar 1",
        "ar",
        "I have {n, plural,zero {zero points}one {a point}two {two points}few {a few points}many {lots of points}other {some other amount of points}}.",
        { n: 1 },
        "I have a point.",
    ],
    [
        "ar 2",
        "ar",
        "I have {n, plural,zero {zero points}one {a point}two {two points}few {a few points}many {lots of points}other {some other amount of points}}.",
        { n: 2 },
        "I have two points.",
    ],
    [
        "ar 5",
        "ar",
        "I have {n, plural,zero {zero points}one {a point}two {two points}few {a few points}many {lots of points}other {some other amount of points}}.",
        { n: 5 },
        "I have a few points.",
    ],
    [
        "ar 20",
        "ar",
        "I have {n, plural,zero {zero points}one {a point}two {two points}few {a few points}many {lots of points}other {some other amount of points}}.",
        { n: 20 },
        "I have lots of points.",
    ],
    [
        "ar 100",
        "ar",
        "I have {n, plural,zero {zero points}one {a point}two {two points}few {a few points}many {lots of points}other {some other amount of points}}.",
        { n: 100 },
        "I have some other amount of points.",
    ],
    [
        "cy 0",
        "cy",
        "I have {n, plural,zero {zero points}one {a point}two {two points}few {a few points}many {lots of points}other {some other amount of points}}.",
        { n: 0 },
        "I have zero points.",
    ],
    [
        "cy 1",
        "cy",
        "I have {n, plural,zero {zero points}one {a point}two {two points}few {a few points}many {lots of points}other {some other amount of points}}.",
        { n: 1 },
        "I have a point.",
    ],
    [
        "cy 2",
        "cy",
        "I have {n, plural,zero {zero points}one {a point}two {two points}few {a few points}many {lots of points}other {some other amount of points}}.",
        { n: 2 },
        "I have two points.",
    ],
    [
        "cy 3",
        "cy",
        "I have {n, plural,zero {zero points}one {a point}two {two points}few {a few points}many {lots of points}other {some other amount of points}}.",
        { n: 3 },
        "I have a few points.",
    ],
    [
        "cy 6",
        "cy",
        "I have {n, plural,zero {zero points}one {a point}two {two points}few {a few points}many {lots of points}other {some other amount of points}}.",
        { n: 6 },
        "I have lots of points.",
    ],
    [
        "cy 100",
        "cy",
        "I have {n, plural,zero {zero points}one {a point}two {two points}few {a few points}many {lots of points}other {some other amount of points}}.",
        { n: 100 },
        "I have some other amount of points.",
    ],
    [
        "fr nested male",
        "fr-FR",
        "{TRAVELLERS} {COUNT, plural, =1 {est {GENDER, select, female {allée} other {allé}}}other {sont {GENDER, select, female {allées} other {allés}}}} à {CITY}.",
        {
            TRAVELLERS: "Lucas, Tony and Drew",
            COUNT: 3,
            GENDER: "male",
            CITY: "Paris",
        },
        "Lucas, Tony and Drew sont allés à Paris.",
    ],
    [
        "fr nested female",
        "fr-FR",
        "{TRAVELLERS} {COUNT, plural, =1 {est {GENDER, select, female {allée} other {allé}}}other {sont {GENDER, select, female {allées} other {allés}}}} à {CITY}.",
        { TRAVELLERS: "Monica", COUNT: 1, GENDER: "female", CITY: "Paris" },
        "Monica est allée à Paris.",
    ],
    [
        "ru 0",
        "ru-RU",
        "{n, plural, =1 {Одна компания опубликовала}one {# компания опубликовала}few {# компании опубликовали}many {# компаний опубликовали}other {# компаний опубликовали}}",
        { n: 0 },
        "0 компаний опубликовали",
    ],
    [
        "ru 1",
        "ru-RU",
        "{n, plural, =1 {Одна компания опубликовала}one {# компания опубликовала}few {# компании опубликовали}many {# компаний опубликовали}other {# компаний опубликовали}}",
        { n: 1 },
        "Одна компания опубликовала",
    ],
    [
        "ru 2",
        "ru-RU",
        "{n, plural, =1 {Одна компания опубликовала}one {# компания опубликовала}few {# компании опубликовали}many {# компаний опубликовали}other {# компаний опубликовали}}",
        { n: 2 },
        "2 компании опубликовали",
    ],
    [
        "ru 5",
        "ru-RU",
        "{n, plural, =1 {Одна компания опубликовала}one {# компания опубликовала}few {# компании опубликовали}many {# компаний опубликовали}other {# компаний опубликовали}}",
        { n: 5 },
        "5 компаний опубликовали",
    ],
    [
        "ru 10",
        "ru-RU",
        "{n, plural, =1 {Одна компания опубликовала}one {# компания опубликовала}few {# компании опубликовали}many {# компаний опубликовали}other {# компаний опубликовали}}",
        { n: 10 },
        "10 компаний опубликовали",
    ],
    [
        "ru 21",
        "ru-RU",
        "{n, plural, =1 {Одна компания опубликовала}one {# компания опубликовала}few {# компании опубликовали}many {# компаний опубликовали}other {# компаний опубликовали}}",
        { n: 21 },
        "21 компания опубликовала",
    ],
    [
        "ordinal 1",
        "en",
        "This is my {year, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} birthday.",
        { year: 1 },
        "This is my 1st birthday.",
    ],
    [
        "ordinal 2",
        "en",
        "This is my {year, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} birthday.",
        { year: 2 },
        "This is my 2nd birthday.",
    ],
    [
        "ordinal 3",
        "en",
        "This is my {year, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} birthday.",
        { year: 3 },
        "This is my 3rd birthday.",
    ],
    [
        "ordinal 4",
        "en",
        "This is my {year, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} birthday.",
        { year: 4 },
        "This is my 4th birthday.",
    ],
    [
        "ordinal 11",
        "en",
        "This is my {year, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} birthday.",
        { year: 11 },
        "This is my 11th birthday.",
    ],
    [
        "ordinal 21",
        "en",
        "This is my {year, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} birthday.",
        { year: 21 },
        "This is my 21st birthday.",
    ],
    [
        "ordinal 22",
        "en",
        "This is my {year, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} birthday.",
        { year: 22 },
        "This is my 22nd birthday.",
    ],
    [
        "ordinal 33",
        "en",
        "This is my {year, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} birthday.",
        { year: 33 },
        "This is my 33rd birthday.",
    ],
    [
        "ordinal 44",
        "en",
        "This is my {year, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} birthday.",
        { year: 44 },
        "This is my 44th birthday.",
    ],
    [
        "ordinal 1024",
        "en",
        "This is my {year, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} birthday.",
        { year: 1024 },
        "This is my 1,024th birthday.",
    ],
    ["pt 0", "pt", "{num, plural, one{one} other{other}}", { num: 0 }, "one"],
    [
        "pt-MZ 0",
        "pt-MZ",
        "{num, plural, one{one} other{other}}",
        { num: 0 },
        "one",
    ],
    [
        "pt-MZ 100",
        "pt-MZ",
        "{num, plural, one{one} other{other}}",
        { num: 100 },
        "other",
    ],
    [
        "negative offset -1",
        "en",
        "{num, plural, offset:-1 =-1{negative one} one{one} other{other}}",
        { num: -1 },
        "negative one",
    ],
    [
        "negative offset 0",
        "en",
        "{num, plural, offset:-1 =-1{negative one} one{one} other{other}}",
        { num: 0 },
        "one",
    ],
    [
        "negative offset 1",
        "en",
        "{num, plural, offset:-1 =-1{negative one} one{one} other{other}}",
        { num: 1 },
        "other",
    ],
    [
        "offset 0",
        "en",
        "{g, plural, offset:1\n =0 {{host} does not give a party.}\n =1 {{host} invites {guest} to their party.}\n =2 {{host} invites {guest} and one other person to their party.}\n other {{host} invites {guest} and # other people to their party.}\n}",
        { host: "The host", guest: "Alice", g: 0 },
        "The host does not give a party.",
    ],
    [
        "offset 1",
        "en",
        "{g, plural, offset:1\n =0 {{host} does not give a party.}\n =1 {{host} invites {guest} to their party.}\n =2 {{host} invites {guest} and one other person to their party.}\n other {{host} invites {guest} and # other people to their party.}\n}",
        { host: "The host", guest: "Alice", g: 1 },
        "The host invites Alice to their party.",
    ],
    [
        "offset 2",
        "en",
        "{g, plural, offset:1\n =0 {{host} does not give a party.}\n =1 {{host} invites {guest} to their party.}\n =2 {{host} invites {guest} and one other person to their party.}\n other {{host} invites {guest} and # other people to their party.}\n}",
        { host: "The host", guest: "Alice", g: 2 },
        "The host invites Alice and one other person to their party.",
    ],
    [
        "offset 3",
        "en",
        "{g, plural, offset:1\n =0 {{host} does not give a party.}\n =1 {{host} invites {guest} to their party.}\n =2 {{host} invites {guest} and one other person to their party.}\n other {{host} invites {guest} and # other people to their party.}\n}",
        { host: "The host", guest: "Alice", g: 3 },
        "The host invites Alice and 2 other people to their party.",
    ],
    [
        "# in plural 1",
        "en",
        "You {count, plural, one {worked for # hour} other {worked for # hours}} today.",
        { count: 1 },
        "You worked for 1 hour today.",
    ],
    [
        "quoted # 1",
        "en",
        "You {count, plural, one {worked for '#' hour} other {worked for '#' hours}} today.",
        { count: 1 },
        "You worked for # hour today.",
    ],
    [
        "# below a select 1",
        "en",
        "You {count, plural,\n one {worked for {unit, select, hour {# hour} other {# unit}}}\n other {worked for {unit, select, hour {# hours} other {# units}}}\n } today.",
        { count: 1, unit: "hour" },
        "You worked for # hour today.",
    ],
    [
        "# in plural 3",
        "en",
        "You {count, plural, one {worked for # hour} other {worked for # hours}} today.",
        { count: 3 },
        "You worked for 3 hours today.",
    ],
    [
        "quoted # 3",
        "en",
        "You {count, plural, one {worked for '#' hour} other {worked for '#' hours}} today.",
        { count: 3 },
        "You worked for # hours today.",
    ],
    [
        "# below a select 3",
        "en",
        "You {count, plural,\n one {worked for {unit, select, hour {# hour} other {# unit}}}\n other {worked for {unit, select, hour {# hours} other {# units}}}\n } today.",
        { count: 3, unit: "hour" },
        "You worked for # hours today.",
    ],
    [
        "integer",
        "en-US",
        "{amount, number, integer}",
        { amount: 123456.78 },
        "123,457",
    ],
    [
        "currency skeleton",
        "en-US",
        "{amount, number, ::currency/GBP .0#}",
        { amount: 123456.789 },
        "£123,456.79",
    ],
    [
        "currency without grouping",
        "en-US",
        "{amount, number, ::currency/CAD .0 group-off}",
        { amount: 123456.78 },
        "CA$123456.8",
    ],
    [
        "bigint plain",
        "en",
        "Value: {value}",
        { value: "big:12345678901234567890" },
        "Value: 12345678901234567890",
    ],
    [
        "bigint number",
        "en",
        "{v, number}",
        { v: "big:99999999999999999999999999" },
        "99,999,999,999,999,999,999,999,999",
    ],
    [
        "bigint currency",
        "en",
        "{v, number, ::currency/USD}",
        { v: "big:1234567890" },
        "$1,234,567,890.00",
    ],
    [
        "bigint scale",
        "en",
        "{v, number, ::scale/100}",
        { v: "big:50" },
        "5,000",
    ],
    [
        "bigint offset 0",
        "en",
        "{count, plural, offset:1 =0 {No items} =1 {One item} other {# items}}",
        { count: "big:0" },
        "No items",
    ],
    [
        "bigint offset 1",
        "en",
        "{count, plural, offset:1 =0 {No items} =1 {One item} other {# items}}",
        { count: "big:1" },
        "One item",
    ],
    [
        "bigint offset 5",
        "en",
        "{count, plural, offset:1 =0 {No items} =1 {One item} other {# items}}",
        { count: "big:5" },
        "4 items",
    ],
    [
        "bigint ordinal 1",
        "en",
        "{p, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}",
        { p: "big:1" },
        "1st",
    ],
    [
        "bigint ordinal 2",
        "en",
        "{p, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}",
        { p: "big:2" },
        "2nd",
    ],
    [
        "bigint ordinal 3",
        "en",
        "{p, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}",
        { p: "big:3" },
        "3rd",
    ],
    [
        "bigint ordinal 4",
        "en",
        "{p, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}",
        { p: "big:4" },
        "4th",
    ],
    [
        "bigint ordinal 21",
        "en",
        "{p, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}",
        { p: "big:21" },
        "21st",
    ],
    [
        "select constructor",
        "en",
        "{v, select, constructor {found} other {other}}",
        { v: "constructor" },
        "found",
    ],
    [
        "select constructor unmatched",
        "en",
        "{v, select, a {found} other {other}}",
        { v: "constructor" },
        "other",
    ],
    [
        "select __proto__",
        "en",
        "{v, select, __proto__ {found} other {other}}",
        { v: "__proto__" },
        "found",
    ],
    [
        "select __proto__ unmatched",
        "en",
        "{v, select, a {found} other {other}}",
        { v: "__proto__" },
        "other",
    ],
    [
        "select toString",
        "en",
        "{v, select, toString {found} other {other}}",
        { v: "toString" },
        "found",
    ],
    [
        "select toString unmatched",
        "en",
        "{v, select, a {found} other {other}}",
        { v: "toString" },
        "other",
    ],
    [
        "select hasOwnProperty",
        "en",
        "{v, select, hasOwnProperty {found} other {other}}",
        { v: "hasOwnProperty" },
        "found",
    ],
    [
        "select hasOwnProperty unmatched",
        "en",
        "{v, select, a {found} other {other}}",
        { v: "hasOwnProperty" },
        "other",
    ],
    ["GH 4490 plain", "en", "hello {name}", { name: "x" }, "hello x"],
];

const messageFormatCases: CaseType[] = [
    ["This is a string.", "en", "This is a string.", {}, "This is a string."],
    [
        "中{test}中国话不用彁字。",
        "en",
        "中{test}中国话不用彁字。",
        { test: "☺" },
        "中☺中国话不用彁字。",
    ],
    ['She said "Hello"', "en", 'She said "Hello"', {}, 'She said "Hello"'],
    ["I see '{many}'", "en", "I see '{many}'", {}, "I see {many}"],
    ["I said '{''Wow!''}'", "en", "I said '{''Wow!''}'", {}, "I said {'Wow!'}"],
    ["I don't know", "en", "I don't know", {}, "I don't know"],
    ["I don''t know", "en", "I don''t know", {}, "I don't know"],
    ["'{'", "en", "'{'", {}, "{"],
    ["'}'", "en", "'}'", {}, "}"],
    ["'{{{'", "en", "'{{{'", {}, "{{{"],
    ["'}}}'", "en", "'}}}'", {}, "}}}"],
    ["'{{{'{test}'}}}'", "en", "'{{{'{test}'}}}'", { test: 4 }, "{{{4}}}"],
    [
        "'{{{'{test, plural, other{#}}'}}}'",
        "en",
        "'{{{'{test, plural, other{#}}'}}}'",
        { test: 4 },
        "{{{4}}}",
    ],
    ["The var is {0}.", "en", "The var is {0}.", { "0": 5 }, "The var is 5."],
    [
        "The vars are {0} and {1}.",
        "en",
        "The vars are {0} and {1}.",
        { "0": 5, "1": -3 },
        "The vars are 5 and -3.",
    ],
    [
        "{VAR, plural, offset:1 other{The var is #.}}",
        "en",
        "{VAR, plural, offset:1 other{The var is #.}}",
        { VAR: 5 },
        "The var is 4.",
    ],
    [
        "{X, plural, other{{Y, select, other{The var is #.}}}}",
        "en",
        "{X, plural, other{{Y, select, other{The var is #.}}}}",
        { X: 5, Y: "key" },
        "The var is #.",
    ],
    [
        "{X, plural, other{# is a '#'}}",
        "en",
        "{X, plural, other{# is a '#'}}",
        { X: 3 },
        "3 is a #",
    ],
    [
        "This is an octothorpe: #",
        "en",
        "This is an octothorpe: #",
        {},
        "This is an octothorpe: #",
    ],
    [
        "{NUM, plural, =34{a} one{b} other{c}}",
        "en",
        "{NUM, plural, =34{a} one{b} other{c}}",
        { NUM: 34 },
        "a",
    ],
    [
        "{X, plural, one{#} other{{Y, select, other{#}}}}",
        "en",
        "{X, plural, one{#} other{{Y, select, other{#}}}}",
        { X: 3, Y: 5 },
        "#",
    ],
    ["{a}{b} x", "en", "{a}{b} x", { a: 1, b: 2 }, "12 x"],
    [
        "{N} is {N, number}",
        "en",
        "{N} is {N, number}",
        { N: 123456 },
        "123456 is 123,456",
    ],
    [
        "{N} is almost {N, number, integer}",
        "en",
        "{N} is almost {N, number, integer}",
        { N: 3.14 },
        "3.14 is almost 3",
    ],
    [
        "{P, number, percent} complete",
        "en",
        "{P, number, percent} complete",
        { P: 0.99 },
        "99% complete",
    ],
    [
        "{HOURS, plural, =0 {{MINUTES, plural, =0 {{SECONDS, plural, =0 {} other {#s}}} other {#m {SECONDS}s}}} other {#h {MINUTES}m {SECONDS}s}}",
        "en",
        "{HOURS, plural, =0 {{MINUTES, plural, =0 {{SECONDS, plural, =0 {} other {#s}}} other {#m {SECONDS}s}}} other {#h {MINUTES}m {SECONDS}s}}",
        { HOURS: 1, MINUTES: 10, SECONDS: 15 },
        "1h 10m 15s",
    ],
    [
        "I am {FEELING, select, a{happy} hasOwnProperty{evil} other{indifferent}}.",
        "en",
        "I am {FEELING, select, a{happy} hasOwnProperty{evil} other{indifferent}}.",
        { FEELING: "toString" },
        "I am indifferent.",
    ],
    [
        "cy 0",
        "cy",
        "{NUM, plural, zero{a} one{b} two{c} few{d} many{e} other{f} =42{omg42}}",
        { NUM: 0 },
        "a",
    ],
    [
        "cy 1",
        "cy",
        "{NUM, plural, zero{a} one{b} two{c} few{d} many{e} other{f} =42{omg42}}",
        { NUM: 1 },
        "b",
    ],
    [
        "cy 2",
        "cy",
        "{NUM, plural, zero{a} one{b} two{c} few{d} many{e} other{f} =42{omg42}}",
        { NUM: 2 },
        "c",
    ],
    [
        "cy 3",
        "cy",
        "{NUM, plural, zero{a} one{b} two{c} few{d} many{e} other{f} =42{omg42}}",
        { NUM: 3 },
        "d",
    ],
    [
        "cy 6",
        "cy",
        "{NUM, plural, zero{a} one{b} two{c} few{d} many{e} other{f} =42{omg42}}",
        { NUM: 6 },
        "e",
    ],
    [
        "cy 15",
        "cy",
        "{NUM, plural, zero{a} one{b} two{c} few{d} many{e} other{f} =42{omg42}}",
        { NUM: 15 },
        "f",
    ],
    [
        "cy 42",
        "cy",
        "{NUM, plural, zero{a} one{b} two{c} few{d} many{e} other{f} =42{omg42}}",
        { NUM: 42 },
        "omg42",
    ],
    [
        "cy ordinal",
        "cy",
        "{num, selectordinal, zero{0,7,8,9} one{1} two{2} few{3,4} many{5,6} other{+}}",
        { num: 5 },
        "5,6",
    ],
    [
        "{NUM, plural, offset:1 =0{a} one{b} other{c}} 0",
        "en",
        "{NUM, plural, offset:1 =0{a} one{b} other{c}}",
        { NUM: 0 },
        "a",
    ],
    [
        "{NUM, plural, offset:1 =0{a} one{b} other{c}} 1",
        "en",
        "{NUM, plural, offset:1 =0{a} one{b} other{c}}",
        { NUM: 1 },
        "c",
    ],
    [
        "{NUM, plural, offset:1 =0{a} one{b} other{c}} 2",
        "en",
        "{NUM, plural, offset:1 =0{a} one{b} other{c}}",
        { NUM: 2 },
        "b",
    ],
    [
        "{NUM, selectordinal, offset:1 =0{literal} one{one} other{other}} 0",
        "en",
        "{NUM, selectordinal, offset:1 =0{literal} one{one} other{other}}",
        { NUM: 0 },
        "literal",
    ],
    [
        "{NUM, selectordinal, offset:1 =0{literal} one{one} other{other}} 1",
        "en",
        "{NUM, selectordinal, offset:1 =0{literal} one{one} other{other}}",
        { NUM: 1 },
        "other",
    ],
    [
        "{NUM, selectordinal, offset:1 =0{literal} one{one} other{other}} 2",
        "en",
        "{NUM, selectordinal, offset:1 =0{literal} one{one} other{other}}",
        { NUM: 2 },
        "one",
    ],
    [
        "I am {NUM, select, a{happy} b{sad} other{indifferent}}. a",
        "en",
        "I am {NUM, select, a{happy} b{sad} other{indifferent}}.",
        { NUM: "a" },
        "I am happy.",
    ],
    [
        "I am {NUM, select, a{happy} b{sad} other{indifferent}}. b",
        "en",
        "I am {NUM, select, a{happy} b{sad} other{indifferent}}.",
        { NUM: "b" },
        "I am sad.",
    ],
    [
        "I am {NUM, select, a{happy} b{sad} other{indifferent}}. q",
        "en",
        "I am {NUM, select, a{happy} b{sad} other{indifferent}}.",
        { NUM: "q" },
        "I am indifferent.",
    ],
    [
        "I have {NUM, plural, one{one friend} other{# friends}}. 0",
        "en",
        "I have {NUM, plural, one{one friend} other{# friends}}.",
        { NUM: 0 },
        "I have 0 friends.",
    ],
    [
        "I have {NUM, plural, one{one friend} other{# friends}}. 1",
        "en",
        "I have {NUM, plural, one{one friend} other{# friends}}.",
        { NUM: 1 },
        "I have one friend.",
    ],
    [
        "I have {NUM, plural, one{one friend} other{# friends}}. 2",
        "en",
        "I have {NUM, plural, one{one friend} other{# friends}}.",
        { NUM: 2 },
        "I have 2 friends.",
    ],
    [
        "The {NUM, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} floor. 0",
        "en",
        "The {NUM, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} floor.",
        { NUM: 0 },
        "The 0th floor.",
    ],
    [
        "The {NUM, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} floor. 1",
        "en",
        "The {NUM, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} floor.",
        { NUM: 1 },
        "The 1st floor.",
    ],
    [
        "The {NUM, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} floor. 2",
        "en",
        "The {NUM, selectordinal, one{#st} two{#nd} few{#rd} other{#th}} floor.",
        { NUM: 2 },
        "The 2nd floor.",
    ],
    [
        "nesting female 0",
        "en",
        "{P} added {N, plural, offset:1     =0 {no one}     =1 {just {G, select, male {him} female {her} other{them}}self}    one {{G, select, male {him} female {her} other{them}}self and one other person}  other {{G, select, male {him} female {her} other{them}}self and # other people}} to {G, select,   male {his} female {her}  other {their}} group.",
        { N: 0, P: "Allie", G: "female" },
        "Allie added no one to her group.",
    ],
    [
        "nesting female 1",
        "en",
        "{P} added {N, plural, offset:1     =0 {no one}     =1 {just {G, select, male {him} female {her} other{them}}self}    one {{G, select, male {him} female {her} other{them}}self and one other person}  other {{G, select, male {him} female {her} other{them}}self and # other people}} to {G, select,   male {his} female {her}  other {their}} group.",
        { N: 1, P: "Allie", G: "female" },
        "Allie added just herself to her group.",
    ],
    [
        "nesting female 2",
        "en",
        "{P} added {N, plural, offset:1     =0 {no one}     =1 {just {G, select, male {him} female {her} other{them}}self}    one {{G, select, male {him} female {her} other{them}}self and one other person}  other {{G, select, male {him} female {her} other{them}}self and # other people}} to {G, select,   male {his} female {her}  other {their}} group.",
        { N: 2, P: "Allie", G: "female" },
        "Allie added herself and one other person to her group.",
    ],
    [
        "nesting female 3",
        "en",
        "{P} added {N, plural, offset:1     =0 {no one}     =1 {just {G, select, male {him} female {her} other{them}}self}    one {{G, select, male {him} female {her} other{them}}self and one other person}  other {{G, select, male {him} female {her} other{them}}self and # other people}} to {G, select,   male {his} female {her}  other {their}} group.",
        { N: 3, P: "Allie", G: "female" },
        "Allie added herself and 2 other people to her group.",
    ],
    [
        "nesting male 0",
        "en",
        "{P} added {N, plural, offset:1     =0 {no one}     =1 {just {G, select, male {him} female {her} other{them}}self}    one {{G, select, male {him} female {her} other{them}}self and one other person}  other {{G, select, male {him} female {her} other{them}}self and # other people}} to {G, select,   male {his} female {her}  other {their}} group.",
        { N: 0, P: "Alex", G: "male" },
        "Alex added no one to his group.",
    ],
    [
        "nesting male 1",
        "en",
        "{P} added {N, plural, offset:1     =0 {no one}     =1 {just {G, select, male {him} female {her} other{them}}self}    one {{G, select, male {him} female {her} other{them}}self and one other person}  other {{G, select, male {him} female {her} other{them}}self and # other people}} to {G, select,   male {his} female {her}  other {their}} group.",
        { N: 1, P: "Alex", G: "male" },
        "Alex added just himself to his group.",
    ],
    [
        "nesting male 2",
        "en",
        "{P} added {N, plural, offset:1     =0 {no one}     =1 {just {G, select, male {him} female {her} other{them}}self}    one {{G, select, male {him} female {her} other{them}}self and one other person}  other {{G, select, male {him} female {her} other{them}}self and # other people}} to {G, select,   male {his} female {her}  other {their}} group.",
        { N: 2, P: "Alex", G: "male" },
        "Alex added himself and one other person to his group.",
    ],
    [
        "nesting male 3",
        "en",
        "{P} added {N, plural, offset:1     =0 {no one}     =1 {just {G, select, male {him} female {her} other{them}}self}    one {{G, select, male {him} female {her} other{them}}self and one other person}  other {{G, select, male {him} female {her} other{them}}self and # other people}} to {G, select,   male {his} female {her}  other {their}} group.",
        { N: 3, P: "Alex", G: "male" },
        "Alex added himself and 2 other people to his group.",
    ],
    [
        "nesting none 0",
        "en",
        "{P} added {N, plural, offset:1     =0 {no one}     =1 {just {G, select, male {him} female {her} other{them}}self}    one {{G, select, male {him} female {her} other{them}}self and one other person}  other {{G, select, male {him} female {her} other{them}}self and # other people}} to {G, select,   male {his} female {her}  other {their}} group.",
        { N: 0, P: "Al", G: "none" },
        "Al added no one to their group.",
    ],
    [
        "nesting none 1",
        "en",
        "{P} added {N, plural, offset:1     =0 {no one}     =1 {just {G, select, male {him} female {her} other{them}}self}    one {{G, select, male {him} female {her} other{them}}self and one other person}  other {{G, select, male {him} female {her} other{them}}self and # other people}} to {G, select,   male {his} female {her}  other {their}} group.",
        { N: 1, P: "Al", G: "none" },
        "Al added just themself to their group.",
    ],
    [
        "nesting none 2",
        "en",
        "{P} added {N, plural, offset:1     =0 {no one}     =1 {just {G, select, male {him} female {her} other{them}}self}    one {{G, select, male {him} female {her} other{them}}self and one other person}  other {{G, select, male {him} female {her} other{them}}self and # other people}} to {G, select,   male {his} female {her}  other {their}} group.",
        { N: 2, P: "Al", G: "none" },
        "Al added themself and one other person to their group.",
    ],
    [
        "nesting none 3",
        "en",
        "{P} added {N, plural, offset:1     =0 {no one}     =1 {just {G, select, male {him} female {her} other{them}}self}    one {{G, select, male {him} female {her} other{them}}self and one other person}  other {{G, select, male {him} female {her} other{them}}self and # other people}} to {G, select,   male {his} female {her}  other {their}} group.",
        { N: 3, P: "Al", G: "none" },
        "Al added themself and 2 other people to their group.",
    ],
];

const icuCases: CaseType[] = [
    [
        "Test4031438 arguments",
        "en",
        "Impossible {1} has occurred -- status code is {0} and message is {2}.",
        { "0": 7, "1": "{1}", "2": "{2}" },
        "Impossible {1} has occurred -- status code is 7 and message is {2}.",
    ],
    [
        "Test4031438 quotes",
        "en",
        "Double '' Quotes {0} test and quoted '{1}' test plus 'other {2} stuff'.",
        { "0": 7, "2": "{2}" },
        "Double ' Quotes 7 test and quoted {1} test plus 'other {2} stuff'.",
    ],
    ["test4293229", "en", "'''{'0}'' '''{0}'''", {}, "'{0}' '{0}'"],
    [
        "Test4105380",
        "en",
        'The disk "{1}" contains {0}.',
        { "0": "f", "1": "MyDisk" },
        'The disk "MyDisk" contains f.',
    ],
    ["Test4118594", "en", "{0}, {0}, {0}", { "0": "x" }, "x, x, x"],
    [
        "PluralFormat offset 1",
        "en",
        "{n, plural, offset:1 one{another meter}other{another # meters}}",
        { n: 1 },
        "another 0 meters",
    ],
    [
        "PluralFormat offset 2",
        "en",
        "{n, plural, offset:1 one{another meter}other{another # meters}}",
        { n: 2 },
        "another meter",
    ],
    [
        "PluralFormat offset 2.5",
        "en",
        "{n, plural, offset:1 one{another meter}other{another # meters}}",
        { n: 2.5 },
        "another 1.5 meters",
    ],
];

/** The values of a case, with its bigints made. */
function readValues(
    values: Record<string, unknown>,
): Record<string, MessageValueType> {
    return Object.fromEntries(
        Object.entries(values).map(([name, value]) => [
            name,
            typeof value === "string" && value.startsWith("big:")
                ? BigInt(value.slice(4))
                : (value as MessageValueType),
        ]),
    );
}

describe.each([
    ["FormatJS", formatJsCases],
    ["messageformat", messageFormatCases],
    ["ICU4J", icuCases],
])("%s formatting cases", (_suite, cases) => {
    it.each(cases)("%s", (_name, locale, message, values, expected) => {
        expect(
            formatMessage({ message, locale, values: readValues(values) }),
        ).toBe(expected);
    });
});

describe("cases that are read as ICU reads them", () => {
    it("adds no factor of 100 to a percent skeleton with a scale", () => {
        // FormatJS gives "12%": it multiplies every percent by 100 again.
        expect(
            formatMessage({
                message: "{n, number, ::percent scale/100}",
                locale: "en",
                values: { n: 0.12 },
            }),
        ).toBe("12%");
    });

    it("quotes from an apostrophe before } in a select inside a plural", () => {
        // messageformat's strict mode writes "'#'"; in ICU the second
        // apostrophe opens a quote, which leaves the message unclosed.
        expect(() =>
            formatMessage({
                message: "{X, plural, one{#} other{{Y, select, other{'#'}}}}",
                locale: "en",
                values: { X: 3, Y: 5 },
            }),
        ).toThrow(RangeError);
    });
});

/**
 * Apostrophe cases of ICU that FormatJS keeps in
 * conformance-tests/icu4j/MessageFormatEscapeOracle.java and
 * MessageFormatEscapingConformanceTest.java (MIT, as above), some of them from
 * ICU's MessagePatternUtilTest (Unicode-3.0, as above).
 */
const icuApostropheCases: [string, string][] = [
    ["Hel'lo!", "Hel'lo!"],
    ["Hel'{o!", "Hel{o!"],
    ["Hel'{'o!", "Hel{o!"],
    ["a'{bc''de'f", "a{bc'def"],
    ["I see '{many}'", "I see {many}"],
    ["I said '{''Wow!''}'", "I said {'Wow!'}"],
    ["I dont know", "I dont know"],
    ["I don't know", "I don't know"],
    ["I don''t know", "I don't know"],
    [
        "abc_{0,plural,other{#'#'#'{'#''}}_def_{1,select,other{sel'}'ect''}}_xyz",
        "abc_3#3{3'_def_sel}ect'_xyz",
    ],
    [
        "Double '' Quotes {0} test and quoted '{1}' test plus 'other {2} stuff'.",
        "Double ' Quotes 3 test and quoted {1} test plus 'other Y stuff'.",
    ],
    ["Use '}}' to close", "Use }} to close"],
    ["Use '}''}' to close", "Use }'} to close"],
];

describe("ICU apostrophe cases", () => {
    it.each(icuApostropheCases)("%j", (message, expected) => {
        const values = { "0": 3, "1": "x", "2": "Y" };

        expect(formatMessage({ message, locale: "en", values })).toBe(expected);
    });
});

/** The rich text cases of FormatJS's index.test.ts. */
describe("FormatJS tag cases", () => {
    const wrap = (children: unknown): { parts: unknown } => ({
        parts: children,
    });

    it.each<[string, Record<string, MessageValueType | object>, unknown[]]>([
        ["hello <b>world</b>", {}, ["hello ", { parts: ["world"] }]],
        [
            "hello <b>world<i>!</i> <br/> </b>",
            {},
            [
                "hello ",
                { parts: ["world", { parts: ["!"] }, " ", { parts: [] }, " "] },
            ],
        ],
        [
            "hello {placeholder} {var2}",
            { placeholder: { name: "gaga" }, var2: { foo: 1 } },
            ["hello ", { name: "gaga" }, " ", { foo: 1 }],
        ],
        [
            "Hello&lt;<b>{text}</b>",
            { text: "<asd>" },
            ["Hello&lt;", { parts: ["<asd>"] }],
        ],
        [
            "&lt; hello <b>world</b> {token} &lt;&gt; <i>{placeholder}</i>",
            { token: "<asd>", placeholder: ">" },
            [
                "&lt; hello ",
                { parts: ["world"] },
                " <asd> &lt;&gt; ",
                { parts: [">"] },
            ],
        ],
        [
            "hello '<b>world</b>' '<a>'{placeholder}'</a>'",
            { placeholder: "<foo>gaga</foo>" },
            ["hello <b>world</b> <a><foo>gaga</foo></a>"],
        ],
        [
            "hello <i>{bar}</i> test",
            { bar: { bar: 1 } },
            ["hello ", { parts: [{ bar: 1 }] }, " test"],
        ],
        [
            "You have {count, plural, =1 {<b>1</b> Message} other {<b>#</b> Messages}}",
            { count: 1000 },
            ["You have ", { parts: ["1,000"] }, " Messages"],
        ],
    ])("%j", (message, values, expected) => {
        // FormatJS keeps `<br/>` as text; here it is an empty tag.
        const tags = { b: wrap, i: wrap, br: wrap };

        expect(
            formatMessageParts<object>({
                message,
                locale: "en",
                values,
                tags,
            }),
        ).toEqual(expected);
    });
});
