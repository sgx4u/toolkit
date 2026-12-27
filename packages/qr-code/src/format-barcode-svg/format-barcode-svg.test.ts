import { describe, expect, it } from "vitest";
import { formatBarcodeSvg } from "./format-barcode-svg.js";
import type { BarcodeFormatType } from "../create-barcode/create-barcode.type.js";

describe("formatBarcodeSvg", () => {
    it("draws the bars and the text with its check digit", () => {
        const svg = formatBarcodeSvg({ text: "9638507", format: "ean8" })!;
        expect(svg).toContain('viewBox="0 0 89 83"');
        expect(svg).toContain('d="M11 11h1v50h-1zM13 11h1v50h-1z');
        expect(svg).toContain(">96385074</text></svg>");
    });

    it("takes the size, the colors and a title", () => {
        const svg = formatBarcodeSvg({
            text: "A",
            height: 20,
            margin: 0,
            isTextShown: false,
            color: "navy",
            backgroundColor: "transparent",
            title: "Box",
        })!;
        expect(svg).toContain('viewBox="0 0 46 20"');
        expect(svg).toContain("<title>Box</title>");
        expect(svg).toContain('<path fill="navy"');
        expect(svg).not.toMatch(/<rect|<text/);
    });

    it("escapes what a user wrote", () => {
        const svg = formatBarcodeSvg({
            text: '</text><script>"&\u0001',
            color: '"/><script>',
        })!;
        expect(svg).not.toContain("<script>");
        expect(svg).toContain(">&lt;/text&gt;&lt;script&gt;&quot;&amp;</text>");
    });

    it("gives nothing for a text it cannot hold, and refuses a bad size", () => {
        expect(formatBarcodeSvg("é")).toBeUndefined();
        for (const height of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
            expect(() => formatBarcodeSvg({ text: "a", height })).toThrow(
                "formatBarcodeSvg: height must be a finite number above 0",
            );
        }
        expect(() => formatBarcodeSvg({ text: "a", margin: -1 })).toThrow(
            "formatBarcodeSvg: margin must be",
        );
        const format = "qr" as BarcodeFormatType;
        expect(() => formatBarcodeSvg({ text: "a", format })).toThrow(
            new RangeError(
                'formatBarcodeSvg: format must be one of code128, code39, ean13, ean8, upca, itf14, received "qr"',
            ),
        );
    });
});
