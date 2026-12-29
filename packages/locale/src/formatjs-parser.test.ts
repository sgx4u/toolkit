import { describe, expect, it } from "vitest";
import { parseMessage } from "./index.js";
import type { MessageNodeType } from "./index.js";

/**
 * The parser cases of FormatJS, from
 * packages/icu-messageformat-parser/integration-tests/test_cases of
 * https://github.com/formatjs/formatjs (MIT, Copyright (c) 2019 FormatJS).
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, subject to the following conditions: the above
 * copyright notice and this permission notice shall be included in all copies
 * or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS",
 * WITHOUT WARRANTY OF ANY KIND.
 *
 * Each case is compared by the structure of its nodes, not by styles or
 * positions. `null` means both readers refuse the message.
 */

/** The structure of some nodes, without their styles. */
function outline(nodes: readonly MessageNodeType[]): unknown[] {
    return nodes.map((node) => {
        switch (node.type) {
            case "text":
                return node.text;
            case "argument":
                return { a: node.name };
            case "number":
                return { n: node.name };
            case "date":
                return { d: node.name };
            case "time":
                return { t: node.name };
            case "count":
                return "#";
            case "tag":
                return { g: node.name, c: outline(node.children) };
            case "select":
            case "plural": {
                const branches = node.branches.map((branch) => [
                    branch.key,
                    outline(branch.nodes),
                ]);
                return node.type === "select"
                    ? { s: node.name, b: branches }
                    : {
                          p: node.name,
                          o: node.isOrdinal,
                          f: node.offset,
                          b: branches,
                      };
            }
        }
    });
}

/** The outline of a message, or `null` when it is refused. */
function read(message: string): unknown[] | null {
    const result = parseMessage(message);
    return result.success ? outline(result.nodes) : null;
}

/** File name, message and the structure FormatJS gives. */
const sameCases: [string, string, unknown[] | null][] = [
    ["basic_argument_1", "{a}", [{ a: "a" }]],
    ["basic_argument_2", "a {b} \nc", ["a ", { a: "b" }, " \nc"]],
    ["date_arg_skeleton_locale_en-GB-u-hc-h12", "{0, date, ::j}", [{ d: "0" }]],
    ["date_arg_skeleton_locale_en-GB", "{0, date, ::j}", [{ d: "0" }]],
    ["date_arg_skeleton_locale_fr-CA-u-hc-h11", "{0, date, ::j}", [{ d: "0" }]],
    ["date_arg_skeleton_locale_fr-CA-u-hc-h12", "{0, date, ::j}", [{ d: "0" }]],
    ["date_arg_skeleton_locale_fr-CA", "{0, date, ::j}", [{ d: "0" }]],
    ["date_arg_skeleton_locale_zh-TW-u-hc-h24", "{0, date, ::j}", [{ d: "0" }]],
    ["date_arg_skeleton_locale_zh-TW", "{0, date, ::j}", [{ d: "0" }]],
    ["date_arg_skeleton_with_j", "{0, date, ::j}", [{ d: "0" }]],
    ["date_arg_skeleton_with_jj", "{0, date, ::jj}", [{ d: "0" }]],
    ["double_apostrophes_1", "a''b", ["a'b"]],
    [
        "duplicate_plural_selectors",
        "You have {count, plural, one {# hot dog} one {# hamburger} one {# sandwich} other {# snacks}} in your lunch bag.",
        null,
    ],
    [
        "duplicate_select_selectors",
        "You have {count, select, one {# hot dog} one {# hamburger} one {# sandwich} other {# snacks}} in your lunch bag.",
        null,
    ],
    ["empty_argument_1", "My name is { }", null],
    ["empty_argument_2", "My name is {\n}", null],
    [
        "escaped_multiple_tags_1",
        "I '<'3 cats. '<a>foo</a>' '<b>bar</b>'",
        ["I <3 cats. <a>foo</a> <b>bar</b>"],
    ],
    [
        "escaped_pound_1",
        "{numPhotos, plural, =0{no photos} =1{one photo} other{'#' photos}}",
        [
            {
                p: "numPhotos",
                o: false,
                f: 0,
                b: [
                    ["=0", ["no photos"]],
                    ["=1", ["one photo"]],
                    ["other", ["# photos"]],
                ],
            },
        ],
    ],
    ["expect_arg_format_1", "My name is {0, }", null],
    ["expect_date_arg_skeleton_whitespace_only", "{0, date, ::   }", null],
    [
        "expect_number_arg_skeleton_double_slash",
        "{0, number, ::currency//USD}",
        null,
    ],
    ["expect_number_arg_skeleton_token_1", "{0, number, ::}", null],
    [
        "expect_number_arg_skeleton_token_option_1",
        "{0, number, ::currency/}",
        null,
    ],
    ["expect_number_arg_skeleton_whitespace_only", "{0, number, ::   }", null],
    ["expect_number_arg_style_1", "{0, number, }", null],
    ["incomplete_nested_message_in_tag", "<a>{a, plural, other {</a>}}", null],
    ["invalid_arg_format_1", "My name is {0, foo}", null],
    ["invalid_close_tag_1", "<a></ b>", null],
    ["invalid_closing_tag_1", "<test>a</123>", null],
    ["invalid_closing_tag_2", "<test>a</", null],
    ["invalid_tag_1", "<test! />", null],
    ["invalid_tag_2", "<test / >", null],
    ["invalid_tag_3", "<test foo />", null],
    ["left_angle_bracket_1", "I <3 cats.", ["I <3 cats."]],
    ["malformed_argument_1", "My name is {0!}", null],
    [
        "negative_offset_1",
        "{c, plural, offset:-2 =-1 { {text} project} other { {text} projects}}",
        [
            {
                p: "c",
                o: false,
                f: -2,
                b: [
                    ["=-1", [" ", { a: "text" }, " project"]],
                    ["other", [" ", { a: "text" }, " projects"]],
                ],
            },
        ],
    ],
    [
        "nested_1",
        "\n    {gender_of_host, select,\n      female {\n        {num_guests, plural, offset:1\n          =0 {{host} does not give a party.}\n          =1 {{host} invites {guest} to her party.}\n          =2 {{host} invites {guest} and one other person to her party.}\n          other {{host} invites {guest} and # other people to her party.}}}\n      male {\n        {num_guests, plural, offset:1\n          =0 {{host} does not give a party.}\n          =1 {{host} invites {guest} to his party.}\n          =2 {{host} invites {guest} and one other person to his party.}\n          other {{host} invites {guest} and # other people to his party.}}}\n      other {\n        {num_guests, plural, offset:1\n          =0 {{host} does not give a party.}\n          =1 {{host} invites {guest} to their party.}\n          =2 {{host} invites {guest} and one other person to their party.}\n          other {{host} invites {guest} and # other people to their party.}}}}\n    ",
        [
            "\n    ",
            {
                s: "gender_of_host",
                b: [
                    [
                        "female",
                        [
                            "\n        ",
                            {
                                p: "num_guests",
                                o: false,
                                f: 1,
                                b: [
                                    [
                                        "=0",
                                        [
                                            { a: "host" },
                                            " does not give a party.",
                                        ],
                                    ],
                                    [
                                        "=1",
                                        [
                                            { a: "host" },
                                            " invites ",
                                            { a: "guest" },
                                            " to her party.",
                                        ],
                                    ],
                                    [
                                        "=2",
                                        [
                                            { a: "host" },
                                            " invites ",
                                            { a: "guest" },
                                            " and one other person to her party.",
                                        ],
                                    ],
                                    [
                                        "other",
                                        [
                                            { a: "host" },
                                            " invites ",
                                            { a: "guest" },
                                            " and ",
                                            "#",
                                            " other people to her party.",
                                        ],
                                    ],
                                ],
                            },
                        ],
                    ],
                    [
                        "male",
                        [
                            "\n        ",
                            {
                                p: "num_guests",
                                o: false,
                                f: 1,
                                b: [
                                    [
                                        "=0",
                                        [
                                            { a: "host" },
                                            " does not give a party.",
                                        ],
                                    ],
                                    [
                                        "=1",
                                        [
                                            { a: "host" },
                                            " invites ",
                                            { a: "guest" },
                                            " to his party.",
                                        ],
                                    ],
                                    [
                                        "=2",
                                        [
                                            { a: "host" },
                                            " invites ",
                                            { a: "guest" },
                                            " and one other person to his party.",
                                        ],
                                    ],
                                    [
                                        "other",
                                        [
                                            { a: "host" },
                                            " invites ",
                                            { a: "guest" },
                                            " and ",
                                            "#",
                                            " other people to his party.",
                                        ],
                                    ],
                                ],
                            },
                        ],
                    ],
                    [
                        "other",
                        [
                            "\n        ",
                            {
                                p: "num_guests",
                                o: false,
                                f: 1,
                                b: [
                                    [
                                        "=0",
                                        [
                                            { a: "host" },
                                            " does not give a party.",
                                        ],
                                    ],
                                    [
                                        "=1",
                                        [
                                            { a: "host" },
                                            " invites ",
                                            { a: "guest" },
                                            " to their party.",
                                        ],
                                    ],
                                    [
                                        "=2",
                                        [
                                            { a: "host" },
                                            " invites ",
                                            { a: "guest" },
                                            " and one other person to their party.",
                                        ],
                                    ],
                                    [
                                        "other",
                                        [
                                            { a: "host" },
                                            " invites ",
                                            { a: "guest" },
                                            " and ",
                                            "#",
                                            " other people to their party.",
                                        ],
                                    ],
                                ],
                            },
                        ],
                    ],
                ],
            },
            "\n    ",
        ],
    ],
    [
        "nested_tags_1",
        "this is <a>nested <b>{placeholder}</b></a>",
        [
            "this is ",
            { g: "a", c: ["nested ", { g: "b", c: [{ a: "placeholder" }] }] },
        ],
    ],
    ["not_escaped_pound_1", "'#'", ["'#'"]],
    ["not_quoted_string_1", "'aa''b'", ["'aa'b'"]],
    ["not_quoted_string_2", "I don't know", ["I don't know"]],
    ["not_self_closing_tag_1", "< test-tag />", ["< test-tag />"]],
    ["number_arg_skeleton_2", "{0, number, :: currency/GBP}", [{ n: "0" }]],
    [
        "number_arg_skeleton_3",
        "{0, number, ::currency/GBP compact-short}",
        [{ n: "0" }],
    ],
    ["number_arg_style_1", "{0, number, percent}", [{ n: "0" }]],
    [
        "number_skeleton_1",
        "{0, number, ::compact-short currency/GBP}",
        [{ n: "0" }],
    ],
    ["number_skeleton_2", "{0, number, ::@@#}", [{ n: "0" }]],
    [
        "number_skeleton_3",
        "{0, number, ::currency/CAD unit-width-narrow}",
        [{ n: "0" }],
    ],
    [
        "number_skeleton_multiple_spaces",
        "{0, number, ::   percent   scale/100   }",
        [{ n: "0" }],
    ],
    ["number_skeleton_trailing_slash", "{0, number, ::compact-short/}", null],
    [
        "number_skeleton_with_tab",
        "{0, number, ::currency/USD\tcompact-short}",
        [{ n: "0" }],
    ],
    ["numeric_tag_1", "<i0>foo</i0>", [{ g: "i0", c: ["foo"] }]],
    ["open_close_tag_1", "<test-tag></test-tag>", [{ g: "test-tag", c: [] }]],
    [
        "open_close_tag_2",
        "<test-tag>foo</test-tag>",
        [{ g: "test-tag", c: ["foo"] }],
    ],
    [
        "open_close_tag_3",
        "<test-tag>foo {0} bar</test-tag>",
        [{ g: "test-tag", c: ["foo ", { a: "0" }, " bar"] }],
    ],
    [
        "open_close_tag_with_args",
        "I <b>have</b> <foo>{numCats, number} some string {placeholder}</foo> cats.",
        [
            "I ",
            { g: "b", c: ["have"] },
            " ",
            {
                g: "foo",
                c: [{ n: "numCats" }, " some string ", { a: "placeholder" }],
            },
            " cats.",
        ],
    ],
    [
        "open_close_tag_with_nested_arg",
        "<bold>You have {\n        count, plural,\n        one {<italic>#</italic> apple}\n        other {<italic>#</italic> apples}\n    }.</bold>",
        [
            {
                g: "bold",
                c: [
                    "You have ",
                    {
                        p: "count",
                        o: false,
                        f: 0,
                        b: [
                            ["one", [{ g: "italic", c: ["#"] }, " apple"]],
                            ["other", [{ g: "italic", c: ["#"] }, " apples"]],
                        ],
                    },
                    ".",
                ],
            },
        ],
    ],
    [
        "plural_arg_1",
        "\n    Cart: {itemCount} {itemCount, plural,\n        one {item}\n        other {items}\n    }",
        [
            "\n    Cart: ",
            { a: "itemCount" },
            " ",
            {
                p: "itemCount",
                o: false,
                f: 0,
                b: [
                    ["one", ["item"]],
                    ["other", ["items"]],
                ],
            },
        ],
    ],
    [
        "plural_arg_2",
        "\n    You have {itemCount, plural,\n        =0 {no items}\n        one {1 item}\n        other {{itemCount} items}\n    }.",
        [
            "\n    You have ",
            {
                p: "itemCount",
                o: false,
                f: 0,
                b: [
                    ["=0", ["no items"]],
                    ["one", ["1 item"]],
                    ["other", [{ a: "itemCount" }, " items"]],
                ],
            },
            ".",
        ],
    ],
    [
        "plural_arg_with_escaped_nested_message",
        "\n    {itemCount, plural,\n        one {item'}'}\n        other {items'}'}\n    }",
        [
            "\n    ",
            {
                p: "itemCount",
                o: false,
                f: 0,
                b: [
                    ["one", ["item}"]],
                    ["other", ["items}"]],
                ],
            },
        ],
    ],
    [
        "plural_arg_with_offset_1",
        "You have {itemCount, plural, offset: 2\n        =0 {no items}\n        one {1 item}\n        other {{itemCount} items}\n    }.",
        [
            "You have ",
            {
                p: "itemCount",
                o: false,
                f: 2,
                b: [
                    ["=0", ["no items"]],
                    ["one", ["1 item"]],
                    ["other", [{ a: "itemCount" }, " items"]],
                ],
            },
            ".",
        ],
    ],
    [
        "plural_with_number_skeleton",
        "{0, plural, one {You have {1, number, ::currency/USD}} other {You have {1, number, ::currency/USD}}}",
        [
            {
                p: "0",
                o: false,
                f: 0,
                b: [
                    ["one", ["You have ", { n: "1" }]],
                    ["other", ["You have ", { n: "1" }]],
                ],
            },
        ],
    ],
    [
        "quoted_pound_sign_1",
        "You {count, plural, one {worked for '#' hour} other {worked for '#' hours}} today.",
        [
            "You ",
            {
                p: "count",
                o: false,
                f: 0,
                b: [
                    ["one", ["worked for # hour"]],
                    ["other", ["worked for # hours"]],
                ],
            },
            " today.",
        ],
    ],
    ["quoted_string_1", "'{a''b}'", ["{a'b}"]],
    ["quoted_string_2", "'}a''b{'", ["}a'b{"]],
    ["quoted_string_3", "aaa'{'", ["aaa{"]],
    ["quoted_string_4", "aaa'}'", ["aaa}"]],
    ["quoted_string_5", "This '{isn''t}' obvious", ["This {isn't} obvious"]],
    ["quoted_tag_1", "'<a>", ["<a>"]],
    ["raw_value", "a''''{x} '{b''''c}'", ["a''", { a: "x" }, " {b''c}"]],
    [
        "select_arg_1",
        "\n    {gender, select,\n        male {He}\n        female {She}\n        other {They}\n    } will respond shortly.",
        [
            "\n    ",
            {
                s: "gender",
                b: [
                    ["male", ["He"]],
                    ["female", ["She"]],
                    ["other", ["They"]],
                ],
            },
            " will respond shortly.",
        ],
    ],
    [
        "select_arg_with_nested_arguments",
        "\n    {taxableArea, select,\n        yes {An additional {taxRate, number, percent} tax will be collected.}\n        other {No taxes apply.}\n    }\n    ",
        [
            "\n    ",
            {
                s: "taxableArea",
                b: [
                    [
                        "yes",
                        [
                            "An additional ",
                            { n: "taxRate" },
                            " tax will be collected.",
                        ],
                    ],
                    ["other", ["No taxes apply."]],
                ],
            },
            "\n    ",
        ],
    ],
    [
        "select_with_number_skeleton",
        "{0, select, female {{1, number, ::currency/EUR} paid} male {{1, number, ::currency/EUR} paid} other {{1, number, ::currency/EUR} paid}}",
        [
            {
                s: "0",
                b: [
                    ["female", [{ n: "1" }, " paid"]],
                    ["male", [{ n: "1" }, " paid"]],
                    ["other", [{ n: "1" }, " paid"]],
                ],
            },
        ],
    ],
    [
        "selectordinal_1",
        "{floor, selectordinal, =0{ground} one{#st} two{#nd} few{#rd} other{#th}} floor",
        [
            {
                p: "floor",
                o: true,
                f: 0,
                b: [
                    ["=0", ["ground"]],
                    ["one", ["#", "st"]],
                    ["two", ["#", "nd"]],
                    ["few", ["#", "rd"]],
                    ["other", ["#", "th"]],
                ],
            },
            " floor",
        ],
    ],
    ["simple_argument_1", "My name is {0}", ["My name is ", { a: "0" }]],
    [
        "simple_argument_2",
        "My name is { name }",
        ["My name is ", { a: "name" }],
    ],
    [
        "simple_date_and_time_arg_1",
        "Your meeting is scheduled for the {dateVal, date} at {timeVal, time}",
        [
            "Your meeting is scheduled for the ",
            { d: "dateVal" },
            " at ",
            { t: "timeVal" },
        ],
    ],
    [
        "simple_number_arg_1",
        "I have {numCats, number} cats.",
        ["I have ", { n: "numCats" }, " cats."],
    ],
    [
        "treat_unicode_nbsp_as_whitespace",
        "\n    {gender, select,\n    ‎male {\n        {He}}\n    ‎female {\n        {She}}\n    ‎other{\n        {They}}}\n    ",
        [
            "\n    ",
            {
                s: "gender",
                b: [
                    ["male", ["\n        ", { a: "He" }]],
                    ["female", ["\n        ", { a: "She" }]],
                    ["other", ["\n        ", { a: "They" }]],
                ],
            },
            "\n    ",
        ],
    ],
    ["trivial_1", "a", ["a"]],
    ["trivial_2", "中文", ["中文"]],
    ["unclosed_argument_1", "My name is { 0", null],
    ["unclosed_argument_2", "My name is { ", null],
    ["unclosed_number_arg_1", "{0, number", null],
    ["unclosed_number_arg_2", "{0, number, percent", null],
    ["unclosed_number_arg_3", "{0, number, ::percent", null],
    ["unclosed_quote_in_number_arg", "{0, number, 'unclosed}", null],
    ["unclosed_quoted_string_1", "a '{a{ {}{}{} ''bb", ["a {a{ {}{}{} 'bb"]],
    ["unclosed_quoted_string_2", "a 'a {}{}", null],
    ["unclosed_quoted_string_3", "a '{a{ {}{}{}}}''' \n {}", null],
    ["unclosed_quoted_string_4", "You have '{count'", ["You have {count"]],
    ["unclosed_quoted_string_5", "You have '{count", ["You have {count"]],
    ["unclosed_quoted_string_6", "You have '{count}", ["You have {count}"]],
    [
        "unclosed_quoted_string_7",
        "You have '{count} {thing}",
        ["You have {count} {thing}"],
    ],
    ["unescaped_string_literal_1", "}", ["}"]],
    ["unmatched_open_close_tag_1", "<a></b>", null],
    ["unmatched_open_close_tag_2", "<a></ab>", null],
    [
        "uppercase_tag_1",
        "this is <a>nested <Button>{placeholder}</Button></a>",
        [
            "this is ",
            {
                g: "a",
                c: ["nested ", { g: "Button", c: [{ a: "placeholder" }] }],
            },
        ],
    ],
];

/** File name, message, whether it is read here, and why it differs. */
const differentCases: [string, string, boolean, string][] = [
    [
        "date_arg_skeleton_1",
        "{0, date, ::yyyy.MM.dd G 'at' HH:mm:ss vvvv}",
        false,
        "a date pattern with punctuation is refused",
    ],
    [
        "date_arg_skeleton_2",
        "{0, date, ::EEE, MMM d, ''yy}",
        false,
        "a date pattern with punctuation is refused",
    ],
    [
        "date_arg_skeleton_3",
        "{0, date, ::h:mm a}",
        false,
        "a date pattern with punctuation is refused",
    ],
    [
        "date_arg_skeleton_with_capital_J",
        "{0, date, ::J}",
        false,
        "J and more than two j are refused",
    ],
    [
        "date_arg_skeleton_with_capital_JJ",
        "{0, date, ::JJ}",
        false,
        "J and more than two j are refused",
    ],
    [
        "date_arg_skeleton_with_jjj",
        "{0, date, ::jjj}",
        false,
        "J and more than two j are refused",
    ],
    [
        "date_arg_skeleton_with_jjjj",
        "{0, date, ::jjjj}",
        false,
        "J and more than two j are refused",
    ],
    [
        "date_arg_skeleton_with_jjjjj",
        "{0, date, ::jjjjj}",
        false,
        "J and more than two j are refused",
    ],
    [
        "date_arg_skeleton_with_jjjjjj",
        "{0, date, ::jjjjjj}",
        false,
        "J and more than two j are refused",
    ],
    [
        "expect_number_arg_skeleton_empty_stem",
        "{0, number, ::/USD}",
        false,
        "an option without a stem is refused",
    ],
    [
        "ignore_tag_number_arg_1",
        "I have <foo>{numCats, number}</foo> cats.",
        true,
        "tags are always read; there is no ignoreTag",
    ],
    [
        "ignore_tags_1",
        "<test-tag></test-tag>",
        true,
        "tags are always read; there is no ignoreTag",
    ],
    [
        "less_than_sign_1",
        "< {level, select, A {1} 4 {2} 3 {3} 2{6} 1{12}} hours",
        false,
        "a missing other branch is refused",
    ],
    [
        "number_skeleton_10",
        "{0, number, ::currency/GBP .00##/@@@ unit-width-full-name}",
        false,
        "fraction with significant digits is refused",
    ],
    [
        "number_skeleton_11",
        "{0, number, ::measure-unit/length-meter .00##/@@@ unit-width-full-name}",
        false,
        "fraction with significant digits is refused",
    ],
    [
        "number_skeleton_12",
        "{0, number, ::scientific/+ee/sign-always}",
        false,
        "exponent options are refused",
    ],
    [
        "number_skeleton_4",
        "{0, number, ::percent .##}",
        false,
        "percent without a scale is refused",
    ],
    [
        "number_skeleton_5",
        "{0, number, ::percent .000*}",
        false,
        "percent without a scale is refused",
    ],
    [
        "number_skeleton_6",
        "{0, number, ::percent .0###}",
        false,
        "percent without a scale is refused",
    ],
    [
        "number_skeleton_7",
        "{0, number, ::percent .00/@##}",
        false,
        "fraction with significant digits is refused",
    ],
    [
        "number_skeleton_8",
        "{0, number, ::percent .00/@@@}",
        false,
        "fraction with significant digits is refused",
    ],
    [
        "number_skeleton_9",
        "{0, number, ::percent .00/@@@@*}",
        false,
        "fraction with significant digits is refused",
    ],
    [
        "number_skeleton_many_tokens",
        "{0, number, ::compact-short unit-width-narrow notation-scientific}",
        false,
        "notation-scientific is not an ICU stem",
    ],
    [
        "quoted_pound_sign_2",
        "You {count, plural, one {worked for '# hour} other {worked for '# hours}} today.",
        false,
        "a missing other branch is refused",
    ],
    ["self_closing_tag_1", "<test-tag />", true, "a self-closing tag is a tag"],
    ["self_closing_tag_2", "<test-tag/>", true, "a self-closing tag is a tag"],
];

describe("FormatJS parser cases", () => {
    it.each(sameCases)("%s", (_file, message, expected) => {
        expect(read(message)).toEqual(expected);
    });

    it.each(differentCases)("%s differs", (_file, message, isRead) => {
        expect(read(message) !== null).toBe(isRead);
    });
});
