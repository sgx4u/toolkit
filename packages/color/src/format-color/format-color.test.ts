import { describe, expect, it } from "vitest";
import { parseColor } from "../parse-color/parse-color.js";
import { formatColor } from "./format-color.js";
import type { ColorFormatType } from "./format-color.type.js";

const formats: ColorFormatType[] = ["hex", "rgb", "hsl", "oklch"];

/** A linear congruential generator so the random colors stay the same on every run. */
function createRandom(seed: number): () => number {
    let state = seed;

    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

        return state / 2 ** 32;
    };
}

describe("formatColor", () => {
    it("gives the results its documentation shows", () => {
        expect(formatColor({ color: "red", format: "hex" })).toBe("#ff0000");
        expect(
            formatColor({ color: "rgb(0 0 255 / 50%)", format: "hex" }),
        ).toBe("#0000ff80");
        expect(formatColor({ color: "#336699", format: "rgb" })).toBe(
            "rgb(51 102 153)",
        );
        expect(formatColor({ color: "white", format: "hsl" })).toBe(
            "hsl(0 0% 100%)",
        );
        expect(formatColor({ color: "black", format: "oklch" })).toBe(
            "oklch(0 0 0)",
        );
        expect(
            formatColor({ color: "not a color", format: "hex" }),
        ).toBeUndefined();
    });

    it("writes alpha only when it is below 1", () => {
        expect(
            formatColor({
                color: { red: 0, green: 0, blue: 255, alpha: 0.5 },
                format: "rgb",
            }),
        ).toBe("rgb(0 0 255 / 0.5)");
        expect(
            formatColor({
                color: "rgb(0 0 255 / 50%)",
                format: "hsl",
            }),
        ).toMatch(/^hsl\(.+ \/ 0\.5\)$/);
        expect(
            formatColor({
                color: { red: 255, green: 0, blue: 0, alpha: 1 },
                format: "oklch",
            }),
        ).not.toContain("/");
        expect(
            formatColor({
                color: { red: 0, green: 0, blue: 0, alpha: 0 },
                format: "hex",
            }),
        ).toBe("#00000000");
    });

    it("rounds channels so parseColor reads the same 8-bit color", () => {
        expect(
            formatColor({
                color: { red: 10.4, green: 10.6, blue: 0 },
                format: "hex",
            }),
        ).toBe("#0a0b00");
        expect(
            formatColor({
                color: { red: 10.4, green: 10.6, blue: 0 },
                format: "rgb",
            }),
        ).toBe("rgb(10 11 0)");
    });

    it("gives a gray hue 0", () => {
        expect(formatColor({ color: "#808080", format: "hsl" })).toBe(
            "hsl(0 0% 50.2%)",
        );
        expect(formatColor({ color: "#808080", format: "oklch" })).toMatch(
            /^oklch\([0-9.]+ 0 0\)$/,
        );
    });

    it("drops trailing zeros", () => {
        const hsl = formatColor({ color: "red", format: "hsl" })!;
        const oklch = formatColor({ color: "red", format: "oklch" })!;

        expect(hsl).not.toMatch(/\.0(?:\s|%|$)/);
        expect(oklch).not.toMatch(/\.0+(?:\s|$)/);
        expect(hsl).toBe("hsl(0 100% 50%)");
    });

    it("reads strings and channel objects the same", () => {
        expect(
            formatColor({
                color: { red: 51, green: 102, blue: 153 },
                format: "hex",
            }),
        ).toBe(formatColor({ color: "#336699", format: "hex" }));
    });

    it("returns undefined for a string that is not a color", () => {
        expect(formatColor({ color: "nope", format: "rgb" })).toBeUndefined();
    });

    it("round-trips many random colors through parseColor", () => {
        const random = createRandom(20261222);

        for (let index = 0; index < 400; index += 1) {
            const color = {
                red: Math.floor(random() * 256),
                green: Math.floor(random() * 256),
                blue: Math.floor(random() * 256),
                alpha: random() < 0.5 ? 1 : random(),
            };

            for (const format of formats) {
                const text = formatColor({ color, format });
                expect(text, `${format} ${JSON.stringify(color)}`).toEqual(
                    expect.any(String),
                );
                const parsed = parseColor(text!);
                expect(parsed, text).toBeDefined();
                expect(Math.round(parsed!.red)).toBe(color.red);
                expect(Math.round(parsed!.green)).toBe(color.green);
                expect(Math.round(parsed!.blue)).toBe(color.blue);
            }
        }
    });

    it("does not change its argument", () => {
        const input = Object.freeze({
            color: Object.freeze({ red: 18, green: 52, blue: 86, alpha: 0.4 }),
            format: "hsl" as const,
        });
        const first = formatColor(input);

        expect(formatColor(input)).toBe(first);
        expect(input.color).toEqual({
            red: 18,
            green: 52,
            blue: 86,
            alpha: 0.4,
        });
    });

    it("clips channels and alpha of a color object outside their range", () => {
        const color = { red: -20, green: 300, blue: 127.5, alpha: -1 };

        expect(formatColor({ color, format: "hex" })).toBe("#00ff8000");
        expect(formatColor({ color, format: "rgb" })).toBe(
            "rgb(0 255 128 / 0)",
        );
        expect(
            formatColor({ color: { ...color, alpha: 2 }, format: "hex" }),
        ).toBe("#00ff80");
    });
});
