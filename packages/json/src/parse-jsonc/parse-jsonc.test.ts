import { describe, expect, it } from "vitest";
import { parseJsonc } from "./parse-jsonc.js";

describe("parseJsonc", () => {
    it("reads a config file with comments and trailing commas", () => {
        const text = `{
    // Compiler settings.
    "compilerOptions": {
        "strict": true, // always
        "lib": ["ES2022",], /* runtime */
    },
    "include": ["src"], // last
}
`;
        expect(parseJsonc(text)).toEqual({
            success: true,
            value: {
                compilerOptions: { strict: true, lib: ["ES2022"] },
                include: ["src"],
            },
        });
    });

    it.each([
        [
            '{"url": "https://example.com/*a*/"}',
            { url: "https://example.com/*a*/" },
        ],
        ['["a,]", "\\"//", ",}"]', ["a,]", '"//', ",}"]],
        ["[1 /* one */, // two\n]", [1]],
        ['{"a": 1, /* why */ }', { a: 1 }],
        ["// only a comment before\r\n42 // and after", 42],
        ["/**/null", null],
        ['{"a": 1, "a": 2}', { a: 2 }],
        ['{"__proto__": {"b": 1}, "a": 1}', { a: 1 }],
        ["\ufeff// saved by an editor\n{}", {}],
        [
            '{"name": "Zoë 👩‍💻", /* 日本語 */ "n": -1.5e3}',
            { name: "Zoë 👩‍💻", n: -1500 },
        ],
    ])("reads %j", (text, value) => {
        expect(parseJsonc(text)).toStrictEqual({ success: true, value });
    });

    it.each([
        ["", "Expected a value, but the text ends", 0, 1, 1],
        ["// nothing\n", "Expected a value, but the text ends", 11, 2, 1],
        ["[,]", "Expected a value", 1, 1, 2],
        ["{,}", "Expected a property name in double quotes", 1, 1, 2],
        ["[1,,]", "Expected a value", 3, 1, 4],
        ["[1,/* a */,]", "Expected a value", 10, 1, 11],
        ["{'a': 1}", "Expected a property name in double quotes", 1, 1, 2],
        ["{a: 1}", "Expected a property name in double quotes", 1, 1, 2],
        ['{"a": 0x1}', "Expected ',' or '}'", 7, 1, 8],
        ['{"port": 08080}', "Expected ',' or '}'", 10, 1, 11],
        ['{"a":1', "Expected ',' or '}', but the text ends", 6, 1, 7],
        [
            '{\n  // note\n  "a": 1\n  "b": 2\n}',
            "Expected ',' or '}'",
            23,
            4,
            3,
        ],
        ["/* a\n b */\r\n[1 2]", "Expected ',' or ']'", 15, 3, 4],
        ['{"a": 1} /* open', "Unterminated comment", 9, 1, 10],
        ["[1, /*/", "Unterminated comment", 4, 1, 5],
        ['"abc // x', "Unterminated string", 9, 1, 10],
        ["\ufeff[1 2]", "Expected ',' or ']'", 4, 1, 4],
        ["{} {}", "Unexpected text after the value", 3, 1, 4],
    ])("reports %j", (text, message, offset, line, column) => {
        expect(parseJsonc(text)).toEqual({
            success: false,
            error: { message, offset, line, column },
        });
    });

    it("reads deep nesting, and says so when the value cannot be built", () => {
        const deep = `${"[".repeat(1000)}${"]".repeat(1000)}`;
        expect(parseJsonc(deep).success).toBe(true);

        const tooDeep = `${"[".repeat(200_000)}"\\u0061"${"]".repeat(200_000)}`;
        expect(parseJsonc(tooDeep)).toEqual({
            success: false,
            error: {
                message: "The value is nested too deeply",
                offset: 0,
                line: 1,
                column: 1,
            },
        });
    });
});

it("reads a text with millions of escapes", () => {
    const value = "\n".repeat(4_000_000);
    const result = parseJsonc(`[${JSON.stringify(value)}, /* x */]`);

    expect(result.success && (result.value as string[])[0] === value).toBe(
        true,
    );
});
