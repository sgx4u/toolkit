import { describe, expect, it } from "vitest";
import { parseYaml } from "../parse-yaml/parse-yaml.js";
import { formatYaml } from "./format-yaml.js";

describe("formatYaml", () => {
    it("writes a config in block style", () => {
        expect(
            formatYaml({
                name: "web",
                replicas: 2,
                ports: [80, [81, 82]],
                env: [{ name: "MODE", value: "on" }],
                labels: {},
                args: [],
                extra: null,
            }),
        ).toBe(
            'name: web\nreplicas: 2\nports:\n  - 80\n  - - 81\n    - 82\nenv:\n  - name: MODE\n    value: "on"\nlabels: {}\nargs: []\nextra: null\n',
        );
    });

    it.each([
        "",
        "no",
        "Y",
        "Null",
        "~",
        "3.10",
        "0x1F",
        "1_000",
        "1:30",
        ".inf",
        "e5",
        "2024-01-01",
        "<<",
        "=",
        "- a",
        "? a",
        "[a]",
        "{a}",
        "*a",
        "&a",
        "!a",
        "|",
        ">",
        "%a",
        "@a",
        "`a",
        "#a",
        "a #b",
        "a: b",
        "a:",
        " a",
        "a ",
        "---",
        "...",
    ])("quotes %j", (text) => {
        expect(formatYaml(text)).toBe(`${JSON.stringify(text)}\n`);
    });

    it.each([
        "text",
        "a b",
        "a#b",
        "http://example.com/a?b=1",
        "${{ secrets.TOKEN }}",
        "/pets/{id}",
        "café",
        "it's",
    ])("leaves %j plain", (text) => {
        expect(formatYaml(text)).toBe(`${text}\n`);
    });

    it.each([
        ["a\nb", "|-\n  a\n  b\n"],
        ["a\n", "|\n  a\n"],
        ["a\n\n\n", "|+\n  a\n\n\n"],
        ["\na\n\n  b", "|-\n\n  a\n\n    b\n"],
        ["\n", '"\\n"\n'],
        [" a\nb", '" a\\nb"\n'],
        ["a \nb", '"a \\nb"\n'],
        ["a\r\nb", '"a\\r\\nb"\n'],
        ["a\tb\n", '"a\\tb\\n"\n'],
        ["a\u0085\u2028\uFEFF\u007f", '"a\\u0085\\u2028\\ufeff\\u007f"\n'],
        ["\uD800", '"\\ud800"\n'],
    ])("writes the text %j", (value, written) => {
        expect(formatYaml(value)).toBe(written);
        expect(parseYaml(written)).toEqual({ success: true, value });
    });

    it.each([
        [1e21, "1.0e+21\n"],
        [1e-7, "1.0e-7\n"],
        [2 ** 60, "1152921504606847000.0\n"],
        [-0, "0\n"],
        [Number.NaN, "null\n"],
    ])("writes the number %d", (value, written) => {
        expect(formatYaml(value)).toBe(written);
    });

    it("reads back what it wrote", () => {
        const value = {
            "": ["", { "a\nb": "c\n", on: false }],
            list: [[[]], [{}], ["x\n\n", "y"]],
            numbers: [0, -1.5, 1e300, 1.5e-9, 9007199254740991],
            ["__proto__"]: { "<<": "<<" },
            "- key": "é 😀",
        };
        const text = formatYaml(value)!;

        expect(parseYaml({ text, hasMergeKeys: true })).toEqual({
            success: true,
            value,
        });
    });

    it("takes a value as JSON.stringify does", () => {
        expect(formatYaml({ a: undefined, b: new Date(0) })).toBe(
            'b: "1970-01-01T00:00:00.000Z"\n',
        );
    });

    it.each([
        ["undefined", undefined],
        ["a function", () => 1],
        ["a BigInt", 1n],
        ["a long key", { ["a".repeat(1025)]: 1 }],
        ["a long key in a list", [{ a: { ["a".repeat(1025)]: 1 } }]],
    ])("gives undefined for %s", (_name, value) => {
        expect(formatYaml(value)).toBeUndefined();
    });

    it("gives undefined for a cycle and for deep nesting", () => {
        const cycle: unknown[] = [];
        cycle.push(cycle);
        let deep: unknown = 1;
        for (let level = 0; level < 501; level++) deep = [deep];

        expect(formatYaml(cycle)).toBeUndefined();
        expect(formatYaml(deep)).toBeUndefined();
    });

    it("writes a key of 1024 characters", () => {
        const key = "a".repeat(1024);

        expect(formatYaml({ [key]: 1 })).toBe(`${key}: 1\n`);
    });

    it("writes 500 levels, and an infinity as null", () => {
        let deep: unknown = 1;
        for (let level = 0; level < 500; level++) deep = [deep];

        expect(formatYaml(deep)).toBeTypeOf("string");
        expect(formatYaml({ a: Infinity, b: -Infinity })).toBe(
            "a: null\nb: null\n",
        );
    });
});
