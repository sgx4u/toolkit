import { describe, expect, it } from "vitest";
import { blendColors } from "./blend-colors.js";

describe("blendColors", () => {
    it("mixes each channel by the alpha of the foreground, without rounding", () => {
        expect(
            blendColors({
                foreground: "rgb(0 0 0 / 50%)",
                background: "white",
            }),
        ).toEqual({ red: 127.5, green: 127.5, blue: 127.5, alpha: 1 });
        expect(
            blendColors({
                foreground: { red: 200, green: 100, blue: 0, alpha: 0.25 },
                background: { red: 0, green: 100, blue: 200 },
            }),
        ).toEqual({ red: 50, green: 100, blue: 150, alpha: 1 });
    });

    it("returns a solid foreground, and the background under a fully see-through one", () => {
        const background = "#336699";

        expect(blendColors({ foreground: "red", background })).toEqual({
            red: 255,
            green: 0,
            blue: 0,
            alpha: 1,
        });
        expect(blendColors({ foreground: "transparent", background })).toEqual({
            red: 51,
            green: 102,
            blue: 153,
            alpha: 1,
        });
    });

    it.each([
        { foreground: "notacolor", background: "white" },
        { foreground: "red", background: "notacolor" },
        { foreground: "red", background: "rgb(0 0 0 / 50%)" },
    ])("returns undefined for $foreground on $background", (pair) => {
        expect(blendColors(pair)).toBeUndefined();
    });
});
