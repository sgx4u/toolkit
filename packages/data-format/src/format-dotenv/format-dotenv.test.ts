import { describe, expect, it } from "vitest";
import { parseDotenv } from "../parse-dotenv/parse-dotenv.js";
import { formatDotenv } from "./format-dotenv.js";

describe("formatDotenv", () => {
    it("writes keys in order and skips a key dotenv cannot read", () => {
        expect(formatDotenv({ HELLO: "world", "bad key": "x" })).toBe(
            "HELLO=world\n",
        );
        expect(formatDotenv({})).toBe("");
    });

    it("quotes a value that parseDotenv would otherwise change", () => {
        expect(formatDotenv({ NOTE: "a # b" })).toBe("NOTE='a # b'\n");
        expect(parseDotenv(formatDotenv({ NOTE: "a # b" }))).toEqual({
            NOTE: "a # b",
        });
    });

    it("writes a carriage return as an escape that parseDotenv reads back", () => {
        expect(formatDotenv({ CR: "a\rb" })).toBe('CR="a\\rb"\n');
        expect(parseDotenv(formatDotenv({ CR: "a\rb" }))).toEqual({
            CR: "a\rb",
        });
    });

    it("leaves out a value that holds every quote character and needs quotes", () => {
        const mixed = "\"'`";
        expect(formatDotenv({ MIXED: mixed, KEEP: "ok" })).toBe("KEEP=ok\n");
        expect(formatDotenv({ HASH: `${mixed} # x` })).toBe("");
        expect(formatDotenv({ CR: '$\r "' })).toBe("");
        expect(formatDotenv({ PLAIN: `x${mixed}` })).toBe(`PLAIN=x${mixed}\n`);
        expect(parseDotenv(formatDotenv({ PLAIN: `x${mixed}` }))).toEqual({
            PLAIN: `x${mixed}`,
        });
    });

    it("round-trips values that end with a backslash and need quotes", () => {
        expect(parseDotenv(formatDotenv({ A: "\t\\" }))).toEqual({
            A: "\t\\",
        });
        expect(parseDotenv(formatDotenv({ A: " \\" }))).toEqual({ A: " \\" });
        expect(parseDotenv(formatDotenv({ A: '"\\' }))).toEqual({ A: '"\\' });
        expect(parseDotenv(formatDotenv({ A: "'\\" }))).toEqual({ A: "'\\" });
        expect(parseDotenv(formatDotenv({ A: "`\\" }))).toEqual({ A: "`\\" });
        expect(parseDotenv(formatDotenv({ A: "\t\\", B: "#x" }))).toEqual({
            A: "\t\\",
            B: "#x",
        });
    });

    it("does not write backslash-n or backslash-r inside double quotes", () => {
        expect(parseDotenv(formatDotenv({ K: "'\\n" }))).toEqual({
            K: "'\\n",
        });
        expect(parseDotenv(formatDotenv({ K: "'\\r" }))).toEqual({
            K: "'\\r",
        });
        expect(formatDotenv({ K: "'\\n" })).not.toContain('"');
        expect(formatDotenv({ K: "'\\r" })).not.toContain('"');
        expect(formatDotenv({ K: "\r\\n" })).toBe("");
        expect(parseDotenv(formatDotenv({ K: '"\\n' }))).toEqual({
            K: '"\\n',
        });
        expect(parseDotenv(formatDotenv({ K: "`\\n" }))).toEqual({
            K: "`\\n",
        });
        expect(formatDotenv({ K: "'`\\n" })).toBe("");
        expect(parseDotenv(formatDotenv({ KEEP: "\\n" }))).toEqual({
            KEEP: "\\n",
        });
    });

    it("leaves out a later key swallowed by a quoted value ending in \\", () => {
        const written = formatDotenv({ A: "'\\", B: "#\ra" });
        expect(written).toBe('A="\'\\"\n');
        expect(parseDotenv(written)).toEqual({ A: "'\\" });
        expect(parseDotenv(formatDotenv({ A: "'\\" }))).toEqual({ A: "'\\" });
        expect(parseDotenv(formatDotenv({ A: "\t\\", B: "#x" }))).toEqual({
            A: "\t\\",
            B: "#x",
        });
    });

    it("round-trips every written key of a random whole file", () => {
        for (let seed = 1; seed <= 80; seed += 1) {
            const values = randomValues(seed);
            const written = formatDotenv(values);
            const read = parseDotenv(written);
            for (const key of Object.keys(read)) {
                expect(values[key]).toBe(read[key]);
            }
            for (const [key, value] of Object.entries(values)) {
                if (!Object.hasOwn(read, key)) continue;
                expect(read[key]).toBe(value);
            }
        }
    });

    it("round-trips random values, including quote characters", () => {
        for (let seed = 1; seed <= 80; seed += 1) {
            const values = randomValues(seed);
            const written = formatDotenv(values);
            const read = parseDotenv(written);
            let sawTrailingQuotedBackslash = false;
            for (const [key, value] of Object.entries(values)) {
                if (mustDrop(key, value)) {
                    expect(Object.hasOwn(read, key)).toBe(false);
                    continue;
                }
                expect(parseDotenv(formatDotenv({ [key]: value }))[key]).toBe(
                    value,
                );
                if (needsQuotes(value) && value.endsWith("\\")) {
                    sawTrailingQuotedBackslash = true;
                }
                if (Object.hasOwn(read, key) && !sawTrailingQuotedBackslash) {
                    expect(read[key]).toBe(value);
                }
            }
            if (!sawTrailingQuotedBackslash) {
                for (const key of Object.keys(read)) {
                    expect(values[key]).toBe(read[key]);
                }
            }
        }
    });

    it("leaves out only the later keys that end with that quote", () => {
        const values = { A: "C:\\x #\\", B: "it's", C: "q'", D: "z" };
        expect(parseDotenv(formatDotenv(values))).toEqual({
            A: values.A,
            B: "it's",
            D: "z",
        });
    });

    it("keeps later keys that hold the quote but do not end with it", () => {
        const values = { PASSWORD: "ab#\\", NAME: "it's", PORT: "80" };
        expect(parseDotenv(formatDotenv(values))).toEqual(values);
    });
});

/** Whether `formatDotenv` must leave `key` out so the text can be read back. */
function mustDrop(key: string, value: string): boolean {
    if (!/^[\w.-]+$/u.test(key)) return true;
    if (value.includes("\r") && value.includes('"')) return true;
    if (holdsEscapedLineBreak(value)) {
        if (value.includes("\r")) return true;
        if (needsQuotes(value) && value.includes("'") && value.includes("`")) {
            return true;
        }
    }
    if (!needsQuotes(value)) return false;

    return value.includes('"') && value.includes("'") && value.includes("`");
}

/** Whether `value` holds a backslash followed by `n` or `r`. */
function holdsEscapedLineBreak(value: string): boolean {
    return value.includes("\\n") || value.includes("\\r");
}

/** Whether `value` must be quoted to survive a parse. */
function needsQuotes(value: string): boolean {
    if (value.length === 0) return false;
    if (value !== value.trim()) return true;
    if (value.includes("#") || value.includes("\n") || value.includes("\r")) {
        return true;
    }
    if (
        value.startsWith("'") ||
        value.startsWith('"') ||
        value.startsWith("`")
    ) {
        return true;
    }

    return false;
}

/** A small record of awkward dotenv values, including quote characters. */
function randomValues(seed: number): Record<string, string> {
    const alphabet = [
        "a",
        " ",
        "#",
        '"',
        "'",
        "`",
        "\n",
        "\r",
        "$",
        "",
        "z",
        "\\",
        "\\n",
        "\\r",
        "n",
        "r",
    ];
    const values: Record<string, string> = {};
    let state = seed * 17 + 3;
    const count = (state % 5) + 1;
    for (let index = 0; index < count; index += 1) {
        state = (state * 33 + 7) % 997;
        const key = `K${String(index)}`;
        const length = (state % 6) + 1;
        let value = "";
        for (let offset = 0; offset < length; offset += 1) {
            state = (state * 33 + 7) % 997;
            value += alphabet[state % alphabet.length] as string;
        }
        if (seed % 7 === 0) value = `"'\``;
        if (seed % 11 === 0) value = ` "${value}" `;
        if (seed % 5 === 0) value = `${value}\\`;
        if (seed % 13 === 0) value = `${value}\\'`;
        if (seed % 17 === 0) value = `\\${value}"`;
        values[key] = value;
    }
    values["bad key"] = "x";

    return values;
}
