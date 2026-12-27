import { describe, expect, it } from "vitest";
import { createQrCode } from "../create-qr-code/create-qr-code.js";
import { formatQrCodeText } from "./format-qr-code-text.js";
import type { QrCodeErrorCorrectionType } from "../create-qr-code/create-qr-code.type.js";

/** Reads the drawn half blocks back into rows of modules. */
function readBlocks(text: string): boolean[][] {
    return text
        .split("\n")
        .flatMap((line) => [
            Array.from(line, (block) => block === "█" || block === "▀"),
            Array.from(line, (block) => block === "█" || block === "▄"),
        ]);
}

describe("formatQrCodeText", () => {
    it("draws the light modules on a dark terminal", () => {
        const { modules, size } = createQrCode("HELLO")!;
        const rows = readBlocks(
            formatQrCodeText({ text: "HELLO", margin: 0 })!,
        );
        expect(rows.slice(0, size)).toEqual(
            modules.map((row) => row.map((isDark) => !isDark)),
        );
    });

    it("draws the dark modules when inverted", () => {
        const { modules, size } = createQrCode("HELLO")!;
        const rows = readBlocks(
            formatQrCodeText({ text: "HELLO", margin: 0, isInverted: true })!,
        );
        expect(rows.slice(0, size)).toEqual(modules);
        expect(rows[size]!.every((isDrawn) => !isDrawn)).toBe(true);
    });

    it("has a margin of 4 modules", () => {
        const lines = formatQrCodeText("HELLO")!.split("\n");
        expect(lines).toHaveLength(15);
        expect(lines[0]).toBe("█".repeat(29));
        expect(lines[1]).toBe("█".repeat(29));
        expect(lines[2]!.startsWith("████ ▄")).toBe(true);
        expect(lines.at(-1)).toBe("▀".repeat(29));
    });

    it("gives undefined for a text that does not fit", () => {
        expect(formatQrCodeText("a".repeat(3000))).toBeUndefined();
    });

    it.each([-1, 0.5, 101])("refuses a margin of %d", (margin) => {
        expect(() => formatQrCodeText({ text: "a", margin })).toThrow(
            `formatQrCodeText: margin must be a whole number from 0 to 100, received ${margin}`,
        );
    });

    it("draws the asked error correction", () => {
        const { modules, size } = createQrCode({
            text: "HELLO",
            errorCorrection: "high",
        })!;
        const rows = readBlocks(
            formatQrCodeText({
                text: "HELLO",
                errorCorrection: "high",
                margin: 0,
                isInverted: true,
            })!,
        );
        expect(rows.slice(0, size)).toEqual(modules);
    });

    it("takes a margin of 100", () => {
        const [line] = formatQrCodeText({ text: "a", margin: 100 })!.split(
            "\n",
        );
        expect(line).toHaveLength(221);
    });

    it.each(["M", "H", "", "toString", null])(
        "throws for an errorCorrection of %j",
        (value) => {
            const errorCorrection = value as QrCodeErrorCorrectionType;
            expect(() =>
                formatQrCodeText({ text: "a", errorCorrection }),
            ).toThrow(
                new RangeError(
                    `formatQrCodeText: errorCorrection must be "low", "medium", "quartile" or "high", received ${JSON.stringify(value)}`,
                ),
            );
        },
    );
});
