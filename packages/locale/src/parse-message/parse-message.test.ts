import { describe, expect, it } from "vitest";
import { parseMessage } from "../index.js";
import type { MessageNodeType } from "../index.js";

/** The nodes of a message that must be read. */
function nodes(message: string): MessageNodeType[] {
    const result = parseMessage(message);
    if (!result.success) throw new Error(result.reason);
    return result.nodes;
}

/** The text of a message that holds only text. */
function text(message: string): string {
    return nodes(message)
        .map((node) => (node.type === "text" ? node.text : `<${node.type}>`))
        .join("");
}

describe("parseMessage", () => {
    it("reads text and an argument", () => {
        expect(parseMessage("Hi {name}")).toEqual({
            success: true,
            nodes: [
                { type: "text", text: "Hi " },
                { type: "argument", name: "name" },
            ],
        });
        expect(nodes("")).toEqual([]);
    });

    it.each([
        ["l'{name}", "l{name}"],
        ["l''{name}", "l'<argument>"],
        ["I don't", "I don't"],
        ["a '#' b", "a '#' b"],
        ["'<b>'", "<b>"],
        ["'{ to the end {x}", "{ to the end {x}"],
        ["a < b > c }", "a < b > c }"],
        ["a </ b", "a </ b"],
        ["a <1>", "a <1>"],
        ["'", "'"],
    ])("reads the quoting of %j", (message, expected) => {
        expect(text(message)).toBe(expected);
    });

    it("reads # only in a plural or a tag inside one", () => {
        expect(nodes("{n, plural, other {<b>#</b>}}")).toEqual([
            {
                type: "plural",
                name: "n",
                isOrdinal: false,
                offset: 0,
                branches: [
                    {
                        key: "other",
                        nodes: [
                            {
                                type: "tag",
                                name: "b",
                                children: [{ type: "count" }],
                            },
                        ],
                    },
                ],
            },
        ]);
        expect(
            nodes("{n, plural, other {{s, select, other {#}}}}"),
        ).toMatchObject([
            {
                branches: [
                    {
                        nodes: [{ branches: [{ nodes: [{ type: "text" }] }] }],
                    },
                ],
            },
        ]);
    });

    it("reads a self-closing tag as an empty one", () => {
        expect(nodes("<br/>")).toEqual(nodes("<br></br>"));
        expect(nodes("<br />")).toEqual(nodes("<br ></br >"));
    });

    it.each([
        ["integer", { maximumFractionDigits: 0 }, 1],
        ["percent", { style: "percent" }, 1],
        ["::%x100", { style: "percent" }, 1],
        ["::scale/100", {}, 100],
        ["::scale/1E2", {}, 100],
        ["::currency/EUR", { style: "currency", currency: "EUR" }, 1],
        ["::currency/EUR unit-width-iso-code", { currencyDisplay: "code" }, 1],
        ["::unit/meter unit-width-narrow", { unitDisplay: "narrow" }, 1],
        ["::unit/meter unit-width-short", { unitDisplay: "short" }, 1],
        ["::measure-unit/length-meter", { unit: "meter" }, 1],
        ["::K", { notation: "compact", compactDisplay: "short" }, 1],
        ["::KK", { compactDisplay: "long" }, 1],
        ["::E0", { notation: "scientific" }, 1],
        ["::EE0", { notation: "engineering" }, 1],
        ["::.00", { minimumFractionDigits: 2, maximumFractionDigits: 2 }, 1],
        ["::.0#", { minimumFractionDigits: 1, maximumFractionDigits: 2 }, 1],
        ["::.00*", { maximumFractionDigits: 20 }, 1],
        [
            "::@@#",
            { minimumSignificantDigits: 2, maximumSignificantDigits: 3 },
            1,
        ],
        ["::@+", { maximumSignificantDigits: 21 }, 1],
        ["::.00/w", { trailingZeroDisplay: "stripIfInteger" }, 1],
        ["::precision-integer/w", { maximumFractionDigits: 0 }, 1],
        ["::000", { minimumIntegerDigits: 3 }, 1],
        ["::integer-width/*00", { minimumIntegerDigits: 2 }, 1],
        ["::group-off", { useGrouping: false }, 1],
        ["::,?", { useGrouping: "min2" }, 1],
        ["::,!", { useGrouping: "always" }, 1],
        ["::group-auto", {}, 1],
        ["::+!", { signDisplay: "always" }, 1],
        ["::currency/EUR sign-accounting", { currencySign: "accounting" }, 1],
        ["::rounding-mode-half-even", { roundingMode: "halfEven" }, 1],
    ])("reads the number style %s", (style, options, scale) => {
        expect(nodes(`{n, number, ${style}}`)).toMatchObject([
            { type: "number", options, scale },
        ]);
    });

    it.each([
        ["date", "", { dateStyle: "medium" }],
        ["time", "", { timeStyle: "medium" }],
        ["date", ", long", { dateStyle: "long" }],
        ["time", ", full", { timeStyle: "full" }],
        [
            "date",
            ", ::GyMMMEd",
            {
                era: "short",
                year: "numeric",
                month: "short",
                weekday: "short",
                day: "numeric",
            },
        ],
        ["date", ", ::yyLLLLLcccc", { year: "2-digit", month: "narrow" }],
        ["time", ", ::jmm", { hour: "numeric", minute: "2-digit" }],
        ["time", ", ::HHmmssSSS", { hourCycle: "h23" }],
        ["time", ", ::hmsa", { hourCycle: "h12" }],
        ["time", ", ::Kk", undefined],
        ["time", ", ::jzzzz", { timeZoneName: "long" }],
        ["time", ", ::Hv", { timeZoneName: "shortGeneric" }],
    ])("reads the %s style %j", (type, style, options) => {
        const result = parseMessage(`{d, ${type}${style}}`);

        if (options === undefined) {
            expect(result.success).toBe(false);
        } else {
            expect(result).toMatchObject({
                nodes: [{ type, options }],
            });
        }
    });

    it.each([
        ["Hi {name", "The argument is not closed.", 3],
        ["{", "The argument is not closed.", 0],
        ["{}", "The argument has no name.", 1],
        ["{,}", "The argument name is not valid.", 1],
        ["{01}", "The argument name is not valid.", 1],
        ["{a b}", "Expected , or } in the argument.", 3],
        ["{a, }", "The argument type is missing.", 4],
        ["{a, spellout}", 'The argument type "spellout" is not supported.', 4],
        ["{a, choice, 0#x}", 'The argument type "choice" is not supported.', 4],
        ["{a, plural}", "A plural needs branches.", 0],
        ["{a, select, x {y}}", 'The select has no "other" branch.', 0],
        ["{a, plural, one {y}}", 'The plural has no "other" branch.', 0],
        [
            "{a, plural, =1 {} =01 {} other {}}",
            'The branch "=01" is there twice.',
            18,
        ],
        ["{a, select, =1 {} other {}}", "The branch key is not valid.", 12],
        ["{a, select, x y}", "A branch key must be followed by {.", 14],
        ["{a, select, other {y", "The branch is not closed.", 18],
        [
            "{a, plural, offset:x other {}}",
            "The offset is not a whole number.",
            19,
        ],
        ["{a, number,}", "The style is empty.", 11],
        ["{a, number, long", "The argument is not closed.", 0],
        [
            "{a, number, #,##0}",
            'The number style "#,##0" is not supported.',
            12,
        ],
        ["{a, number, ::}", "The number skeleton is empty.", 12],
        ["<a>x", "The tag is not closed.", 0],
        ["<a", "The tag is not closed.", 0],
        ['<a href="x">y</a>', "A tag takes no attributes and ends with >.", 0],
        ["<a></b>", "The closing tag does not match <a>.", 3],
        ["x</a>", "The closing tag has no opening tag.", 1],
        [
            "{a, select, other {</b>}}",
            "The closing tag has no opening tag.",
            19,
        ],
    ])("refuses %j", (message, reason, index) => {
        expect(parseMessage(message)).toEqual({
            success: false,
            reason,
            index,
        });
    });

    it.each([
        "{n, number, currency}",
        "{n, number, ::percent}",
        "{n, number, ::percent .00}",
        "{n, number, ::currency/EUR percent}",
        "{n, number, ::currency/EURO}",
        "{n, number, ::unit/parsec-of-cheese}",
        "{n, number, ::.00 .0}",
        "{n, number, ::scale/x}",
        "{n, number, ::unit-width-hidden}",
        "{n, number, ::unit-width-full-name}",
        "{n, number, ::compact-short unit-width-full-name}",
        "{n, number, ::unit/meter unit-width-iso-code}",
        "{n, number, ::sign-accounting}",
        "{n, number, ::unit/meter sign-accounting-always}",
        "{n, number, ::precision-increment/5}",
        "{n, number, ::integer-width/##0}",
        "{n, number, ::compact-short/x}",
        "{d, date, yyyy-MM-dd}",
        "{d, date, ::yyyy-MM-dd}",
        "{d, date, ::MM LLL}",
        "{d, date, ::e}",
        "{d, date, ::}",
        "{d, time, ::jjj}",
        "{d, time, ::SSSS}",
        "{d, time, ::zzzzz}",
        "{d, time, ::a}",
        "{d, time, ::ma}",
        "{d, date, ::yMda}",
        "{d, time, ::z}",
        "{d, time, ::vvvv}",
        "{d, date, ::G}",
        "{d, date, ::Gz}",
        "{d, date, ::GME}",
        "{d, date, ::GMMM}",
        "{d, date, ::GMMMMEHm}",
        "{d, time, ::hSSS}",
        "{d, time, ::mSSS}",
        "{d, time, ::hsSSS}",
        "{d, time, ::hs}",
        "{d, time, ::js}",
        "{d, date, ::yd}",
        "{d, date, ::Gd}",
        "{d, date, ::GyEdhm}",
        "{d, time, ::ssS}",
        "{d, time, ::ssSv}",
        "{d, time, ::mmv}",
        "{n, number, ::percent scale/1 unit-width-full-name}",
        "{n, number, ::unit-width-full-name %x100}",
    ])("refuses the style of %j", (message) => {
        expect(parseMessage(message).success).toBe(false);
    });

    it("says how to write a currency and a percent", () => {
        expect(parseMessage("{n, number, currency}")).toMatchObject({
            reason: expect.stringContaining("::currency/EUR") as string,
        });
        expect(parseMessage("{n, number, ::percent}")).toMatchObject({
            reason: expect.stringContaining("::%x100") as string,
        });
    });

    it.each([
        "{d, date, ::GyMMM}",
        "{d, date, ::GMMMd}",
        "{d, time, ::hms}",
        "{d, time, ::msSSS}",
        "{d, time, ::SSS}",
        "{d, time, ::sS}",
        "{d, date, ::yMd}",
        "{d, date, ::Ed}",
    ])("reads the style of %j", (message) => {
        expect(parseMessage(message).success).toBe(true);
    });

    it("takes a name in any script and a number", () => {
        expect(nodes("{ űá }{0}")).toEqual([
            { type: "argument", name: "űá" },
            { type: "argument", name: "0" },
        ]);
    });
});
