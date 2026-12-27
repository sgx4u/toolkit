import { describe, expect, it } from "vitest";
import { getWcagContrastLevel } from "./get-wcag-contrast-level.js";

const white = "#ffffff";

describe("getWcagContrastLevel", () => {
    it("rates black on white AAA and a color on itself fail", () => {
        expect(
            getWcagContrastLevel({ foreground: "black", background: "white" }),
        ).toBe("AAA");
        expect(
            getWcagContrastLevel({
                foreground: "#123456",
                background: "#123456",
            }),
        ).toBe("fail");
    });

    it("uses normal text when usage is left out", () => {
        expect(
            getWcagContrastLevel({ foreground: "#767676", background: white }),
        ).toBe("AA");
    });

    it("rates normal text around 4.5 and 7", () => {
        const options = { background: white, usage: "normal-text" } as const;
        expect(
            getWcagContrastLevel({ ...options, foreground: "#595959" }),
        ).toBe("AAA");
        expect(
            getWcagContrastLevel({ ...options, foreground: "#5a5a5a" }),
        ).toBe("AA");
        expect(
            getWcagContrastLevel({ ...options, foreground: "#767676" }),
        ).toBe("AA");
        expect(
            getWcagContrastLevel({ ...options, foreground: "#777777" }),
        ).toBe("fail");
    });

    it("rates large text around 3 and 4.5", () => {
        const options = { background: white, usage: "large-text" } as const;
        expect(
            getWcagContrastLevel({ ...options, foreground: "#767676" }),
        ).toBe("AAA");
        expect(
            getWcagContrastLevel({ ...options, foreground: "#777777" }),
        ).toBe("AA");
        expect(
            getWcagContrastLevel({ ...options, foreground: "#949494" }),
        ).toBe("AA");
        expect(
            getWcagContrastLevel({ ...options, foreground: "#959595" }),
        ).toBe("fail");
    });

    it("rates non-text AAA once it reaches 3", () => {
        const options = { background: white, usage: "non-text" } as const;
        expect(
            getWcagContrastLevel({ ...options, foreground: "#949494" }),
        ).toBe("AAA");
        expect(
            getWcagContrastLevel({ ...options, foreground: "#959595" }),
        ).toBe("fail");
    });

    it("blends a see-through foreground over the background", () => {
        expect(
            getWcagContrastLevel({
                foreground: "rgba(0, 0, 0, 0.1)",
                background: white,
            }),
        ).toBe("fail");
        expect(
            getWcagContrastLevel({
                foreground: "rgba(0, 0, 0, 0.9)",
                background: white,
            }),
        ).toBe("AAA");
    });

    it("gives undefined for a see-through background", () => {
        expect(
            getWcagContrastLevel({
                foreground: "black",
                background: { red: 255, green: 255, blue: 255, alpha: 0.2 },
            }),
        ).toBeUndefined();
    });

    it("gives undefined for a string that is not a color", () => {
        expect(
            getWcagContrastLevel({ foreground: "nope", background: white }),
        ).toBeUndefined();
        expect(
            getWcagContrastLevel({ foreground: "black", background: "nope" }),
        ).toBeUndefined();
    });

    it("takes colors as objects", () => {
        expect(
            getWcagContrastLevel({
                foreground: { red: 0, green: 0, blue: 0 },
                background: { red: 255, green: 255, blue: 255 },
            }),
        ).toBe("AAA");
    });

    it("does not change the argument", () => {
        const options = Object.freeze({
            foreground: Object.freeze({ red: 0, green: 0, blue: 0, alpha: 1 }),
            background: Object.freeze({
                red: 255,
                green: 255,
                blue: 255,
                alpha: 1,
            }),
            usage: "large-text",
        } as const);

        expect(getWcagContrastLevel(options)).toBe("AAA");
        expect(options.background.red).toBe(255);
    });
});
