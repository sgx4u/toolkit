import { describe, expect, it } from "vitest";
import { parseToml } from "../parse-toml/parse-toml.js";
import { formatToml } from "./format-toml.js";

/** The text written for a value, checked to read back as the value. */
function write(value: unknown): string {
    const text = formatToml(value)!;
    expect(parseToml(text)).toEqual({ success: true, value });
    return text;
}

describe("formatToml", () => {
    it("writes tables and arrays of tables", () => {
        expect(
            write({
                package: { name: "app" },
                dependencies: {
                    serde: { version: "1", features: ["derive"] },
                },
            }),
        ).toBe(
            '[package]\nname = "app"\n\n[dependencies.serde]\nversion = "1"\nfeatures = ["derive"]\n',
        );
        expect(
            write({ bin: [{ name: "a" }, { name: "b" }], debug: true }),
        ).toBe('debug = true\n\n[[bin]]\nname = "a"\n\n[[bin]]\nname = "b"\n');
    });

    it("writes the values of a table before its sections", () => {
        expect(write({ a: { b: {}, c: 1 }, d: 2 })).toBe(
            "d = 2\n\n[a]\nc = 1\n\n[a.b]\n",
        );
    });

    it("writes empty tables, arrays and elements", () => {
        expect(write({})).toBe("");
        expect(write({ a: {} })).toBe("[a]\n");
        expect(write({ a: [] })).toBe("a = []\n");
        expect(write({ a: [{}, {}] })).toBe("[[a]]\n\n[[a]]\n");
        expect(write({ a: { b: [{ c: { d: 1 } }] } })).toBe(
            "[[a.b]]\n\n[a.b.c]\nd = 1\n",
        );
    });

    it("writes tables of a mixed or nested array inline", () => {
        expect(write({ a: [1, { b: [2], "c d": {} }], e: [[{ f: 1 }]] })).toBe(
            'a = [1, { b = [2], "c d" = {} }]\ne = [[{ f = 1 }]]\n',
        );
    });

    it("keeps an array on a line of 80 characters and breaks one of 81", () => {
        const fits = "x".repeat(72);
        const long = "x".repeat(73);

        expect(write({ a: [fits] })).toBe(`a = ["${fits}"]\n`);
        expect(write({ a: [fits] })).toHaveLength(81);
        expect(write({ a: [long] })).toBe(`a = [\n  "${long}",\n]\n`);
        expect(write({ a: [[long], { b: [long] }] })).toBe(
            `a = [\n  ["${long}"],\n  { b = ["${long}"] },\n]\n`,
        );
    });

    it("quotes a key that may not stand bare", () => {
        expect(write({ "": 1, "a.b": 2, é: 3, "a-b_1": 4 })).toBe(
            '"" = 1\n"a.b" = 2\n"é" = 3\na-b_1 = 4\n',
        );
        expect(write({ "a b": { "c\nd": {} } })).toBe('["a b"."c\\nd"]\n');
    });

    it("keeps __proto__ a key", () => {
        const value = JSON.parse('{"__proto__": {"__proto__": 1}}') as unknown;

        expect(formatToml(value)).toBe("[__proto__]\n__proto__ = 1\n");
    });

    it.each([
        ["C:\\Users\\new", '"C:\\\\Users\\\\new"'],
        ["\x7F\x1B\x00\t", '"\\u007f\\u001b\\u0000\\t"'],
        ["a\nb", '"""\na\nb"""'],
        ["\n", '"""\n\n"""'],
        ["\na", '"""\n\na"""'],
        ['a\n"', '"""\na\n\\""""'],
        ['a\n""""""', '"""\na\n""\\"""\\""""'],
        ['a\n\\"', '"""\na\n\\\\\\""""'],
        ["a\r\nb\\ \n", '"""\na\\r\nb\\\\ \n"""'],
        ["\x7F\n\x0C", '"""\n\\u007f\n\\f"""'],
    ])("writes %j", (text, written) => {
        expect(write({ a: text })).toBe(`a = ${written}\n`);
    });

    it("reads back every short text of quotes, breaks and backslashes", () => {
        const characters = ['"', "\\", "\n", "\r", "a", "'"];
        let texts = [""];
        for (let length = 0; length < 6; length++) {
            texts = texts.flatMap((text) =>
                characters.map((character) => text + character),
            );
            for (const text of texts) write({ a: text });
        }
    });

    it("keeps text in an array on one line", () => {
        expect(write({ a: ["b\nc"] })).toBe('a = ["b\\nc"]\n');
    });

    it("writes numbers so that they read back the same", () => {
        expect(
            write({
                a: [1, -1, 1.5, 1e-7, 2 ** 53, -(2 ** 60), 1e21],
                b: [Number.NaN, Infinity, -Infinity, -0],
            }),
        ).toBe(
            "a = [1, -1, 1.5, 1e-7, 9007199254740992.0, -1152921504606847000.0, 1e+21]\nb = [nan, inf, -inf, -0.0]\n",
        );
    });

    it("writes a Date as a date-time", () => {
        const date = new Date("2024-03-05T09:30:00Z");

        expect(formatToml({ a: date, b: [date] })).toBe(
            "a = 2024-03-05T09:30:00.000Z\nb = [2024-03-05T09:30:00.000Z]\n",
        );
        expect(formatToml({ a: new Date("0000-01-01T00:00:00Z") })).toBe(
            "a = 0000-01-01T00:00:00.000Z\n",
        );
    });

    it("takes a value as JSON.stringify does", () => {
        const value = {
            a: undefined,
            b: () => 1,
            c: Symbol("c"),
            d: { toJSON: (key: string) => `key ${key}` },
            e: { toJSON: () => undefined },
            [Symbol("f")]: 1,
        };

        expect(formatToml(value)).toBe('d = "key d"\n');
        expect(formatToml({ toJSON: () => ({ a: 1 }) })).toBe("a = 1\n");
    });

    it("writes an object that is shared and not a cycle", () => {
        const shared = { b: 1 };

        expect(write({ a: shared, c: [shared, shared], d: [[shared]] })).toBe(
            "d = [[{ b = 1 }]]\n\n[a]\nb = 1\n\n[[c]]\nb = 1\n\n[[c]]\nb = 1\n",
        );
    });

    it("writes a table with a long header path inline", () => {
        const key = "k".repeat(1100);

        expect(write({ a: { [key]: { b: { c: 1 } } } })).toBe(
            `[a]\n${key} = { b = { c = 1 } }\n`,
        );
        expect(write({ [key]: [{ b: 1 }] })).toBe(
            `${key} = [\n  { b = 1 },\n]\n`,
        );
        expect(write({ ["k".repeat(1024)]: {} })).toBe(
            `[${"k".repeat(1024)}]\n`,
        );
    });

    it.each([
        ["an array", [1]],
        ["text", "a"],
        ["a number", 1],
        ["null", null],
        ["undefined", undefined],
        ["a Date", new Date(0)],
        ["a null property", { a: null }],
        ["a deep null", { a: [{ b: null }] }],
        ["undefined in an array", { a: [undefined] }],
        ["a hole", { a: new Array(1) }],
        ["a function in an array", { a: [() => 1] }],
        ["a symbol in an array", { a: [Symbol("a")] }],
        ["a BigInt", { a: 1n }],
        ["an invalid Date", { a: new Date(Number.NaN) }],
        ["a year above 9999", { a: new Date("+010000-01-01T00:00:00Z") }],
        ["a year below 0000", { a: new Date("-000001-01-01T00:00:00Z") }],
        ["a lone surrogate", { a: "\uD800" }],
        ["a lone surrogate in a key", { "\uDC00": 1 }],
        [
            "a getter that throws",
            {
                get a(): number {
                    throw new Error("no");
                },
            },
        ],
        [
            "a toJSON that throws",
            {
                toJSON: () => {
                    throw new Error("no");
                },
            },
        ],
    ])("returns undefined for %s", (_name, value) => {
        expect(formatToml(value)).toBeUndefined();
    });

    it("returns undefined for a cycle, also a branching one", () => {
        const table: Record<string, unknown> = {};
        table.a = table;
        table.b = table;
        const array: unknown[] = [];
        array.push(array, array);

        expect(formatToml(table)).toBeUndefined();
        expect(formatToml({ a: array })).toBeUndefined();
    });

    it("writes 500 levels and no more", () => {
        let value: unknown = {};
        for (let level = 1; level < 500; level++) value = { a: value };

        expect(parseToml(formatToml(value)!).success).toBe(true);
        expect(formatToml({ a: value })).toBeUndefined();
    });
});
