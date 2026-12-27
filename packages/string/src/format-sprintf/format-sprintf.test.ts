import { describe, expect, it } from "vitest";
import { formatSprintf } from "./format-sprintf.js";

describe("formatSprintf", () => {
    it("formats the safe subset", () => {
        expect(formatSprintf({ template: "Hi %s", values: ["Ada"] })).toBe(
            "Hi Ada",
        );
        expect(
            formatSprintf({ template: "%d %f %%", values: [1.9, 1.5] }),
        ).toBe("1 1.5 %");
        expect(formatSprintf({ template: "%1$s %1$s", values: ["A"] })).toBe(
            "A A",
        );
        expect(formatSprintf({ template: "%j", values: [{ a: 1 }] })).toBe(
            '{"a":1}',
        );
        expect(formatSprintf({ template: "%s", values: [] })).toBeUndefined();
        expect(formatSprintf({ template: "%j", values: [1n] })).toBe(
            "undefined",
        );
        expect(formatSprintf({ template: "%j", values: [undefined] })).toBe(
            "undefined",
        );
        expect(formatSprintf({ template: "a %s b %%", values: ["x"] })).toBe(
            "a x b %",
        );
    });

    it("returns undefined for an invalid template", () => {
        expect(
            formatSprintf({ template: "100%", values: ["a"] }),
        ).toBeUndefined();
        expect(
            formatSprintf({ template: "%1", values: ["a"] }),
        ).toBeUndefined();
        expect(
            formatSprintf({ template: "%0$s", values: ["a"] }),
        ).toBeUndefined();
        expect(
            formatSprintf({ template: "%x", values: ["a"] }),
        ).toBeUndefined();
        expect(
            formatSprintf({ template: "%2$s", values: ["a"] }),
        ).toBeUndefined();
    });

    it("copies unicode templates and does not change frozen values", () => {
        expect(formatSprintf({ template: "", values: [] })).toBe("");
        expect(formatSprintf({ template: "👨‍👩‍👧", values: [] })).toBe("👨‍👩‍👧");
        expect(formatSprintf({ template: "e\u0301", values: [] })).toBe(
            "e\u0301",
        );
        expect(formatSprintf({ template: "\uD800", values: [] })).toBe(
            "\uD800",
        );
        const values = Object.freeze(["Ada"]);
        const input = Object.freeze({ template: "Hi %s", values });
        expect(formatSprintf(input)).toBe("Hi Ada");
        expect(values).toEqual(["Ada"]);
    });

    it("writes undefined when a value cannot be converted", () => {
        expect(formatSprintf({ template: "%s", values: [Symbol("x")] })).toBe(
            "Symbol(x)",
        );
        expect(
            formatSprintf({
                template: "%s",
                values: [
                    {
                        toString() {
                            throw new Error("no");
                        },
                    },
                ],
            }),
        ).toBe("undefined");
        const circular: { self?: unknown } = {};
        circular.self = circular;
        expect(formatSprintf({ template: "%j", values: [circular] })).toBe(
            "undefined",
        );
        expect(formatSprintf({ template: "%d", values: [Symbol("x")] })).toBe(
            "NaN",
        );
    });

    it("finishes a long template quickly", () => {
        const started = Date.now();
        expect(
            formatSprintf({ template: "a".repeat(100_000), values: [] }),
        ).toHaveLength(100_000);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});

describe("formatSprintf flags, width and precision", () => {
    it.each([
        ["%.2f", [3.14159], "3.14"],
        ["%.0f", [2], "2"],
        ["%.f", [2.4], "2"],
        ["%05d", [42], "00042"],
        ["%05d", [-3], "-0003"],
        ["%+05d", [3], "+0003"],
        ["% d", [3], " 3"],
        ["%+d", [-3], "-3"],
        ["%-5d|", [42], "42   |"],
        ["%-05d|", [42], "42   |"],
        ["%5s", ["ab"], "   ab"],
        ["%05s", ["ab"], "   ab"],
        ["%05s", ["12"], "   12"],
        ["%05f", [Number.NaN], "  NaN"],
        ["%.1s", ["👨‍👩‍👧x"], "👨‍👩‍👧"],
        ["%3s", ["é"], "  é"],
        ["%1$06.2f %1$s", [1.5], "001.50 1.5"],
        ["%2s%%", ["abc"], "abc%"],
        ["%d", [9007199254740993n], "9007199254740993"],
        ["%i", [-9007199254740993n], "-9007199254740993"],
        ["%+020d", [9007199254740993n], "+0009007199254740993"],
    ])("formats %j", (template, values, expected) => {
        expect(formatSprintf({ template, values })).toBe(expected);
    });

    it.each(["%.101f", "%.2d", "%.2j", "%5", "%x", "%0$s", "%*d"])(
        "refuses %j",
        (template) => {
            expect(formatSprintf({ template, values: [1] })).toBeUndefined();
        },
    );

    it("limits the padding of one call", () => {
        const text = formatSprintf({
            template: "%999999999s%999999999s",
            values: ["a", "b"],
        });

        expect(text).toHaveLength(1_000_002);
    });

    it("reads a long run of zeros quickly", () => {
        const started = Date.now();
        const template = `%${"0".repeat(100_000)}x`;

        expect(formatSprintf({ template, values: [1] })).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(2000);
    });
});
