import { describe, expect, it } from "vitest";
import { parseContentDisposition } from "../parse-content-disposition/parse-content-disposition.js";
import { formatContentDisposition } from "./format-content-disposition.js";

describe("formatContentDisposition", () => {
    it.each(['a "b"; c\\d.txt', "naïve €.txt", "100%41.txt", "日本語.pdf"])(
        "writes %s so it reads back",
        (filename) => {
            const value = formatContentDisposition({ filename })!;

            expect(value).toMatch(/^[ -~]+$/);
            expect(parseContentDisposition(value)?.filename).toBe(filename);
        },
    );

    it("writes the type alone", () => {
        expect(formatContentDisposition({ type: "inline" })).toBe("inline");
    });

    it.each([
        { filename: "a\r\nSet-Cookie: x=1" },
        { filename: "a\tb" },
        { filename: "a\u0000" },
        { filename: "a", type: "in line" },
        { type: "a;b" },
    ])("gives undefined for %o", (input) => {
        expect(formatContentDisposition(input)).toBeUndefined();
    });

    it("writes a lone surrogate without failing", () => {
        expect(formatContentDisposition({ filename: "\uD800" })).toContain(
            "%EF%BF%BD",
        );
    });

    it("sends a name with a percent escape encoded too", () => {
        expect(formatContentDisposition({ filename: "a%41.txt" })).toBe(
            `attachment; filename="a%41.txt"; filename*=UTF-8''a%2541.txt`,
        );
        expect(formatContentDisposition({ filename: "100%.txt" })).toBe(
            'attachment; filename="100%.txt"',
        );
    });

    it("writes a name with a long run of marks in time", () => {
        const filename = `a${"\u0301\u0323".repeat(100_000)}.txt`;
        const start = performance.now();
        const value = formatContentDisposition({ filename });

        expect(value).toMatch(/^attachment; filename="a\.txt"; /);
        expect(performance.now() - start).toBeLessThan(2000);
    });
});
