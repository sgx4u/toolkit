import { describe, expect, it } from "vitest";
import { createQrCode } from "../create-qr-code/create-qr-code.js";
import { formatQrCodeSvg } from "./format-qr-code-svg.js";
import type { QrCodeErrorCorrectionType } from "../create-qr-code/create-qr-code.type.js";

describe("formatQrCodeSvg", () => {
    it("draws the modules of createQrCode as one path with merged runs", () => {
        const text = "upi://pay?pa=shop@bank&am=10";
        const { modules, size } = createQrCode(text)!;
        const svg = formatQrCodeSvg(text)!;

        expect(svg.match(/<path /g)).toHaveLength(1);
        const drawn = Array.from({ length: size }, () =>
            Array.from({ length: size }, () => false),
        );
        let previousRow = -1;
        let previousEnd = -1;
        for (const [, x, y, width] of svg.matchAll(
            /M(\d+) (\d+)h(\d+)v1h-\3z/g,
        )) {
            const row = Number(y) - 4;
            const start = Number(x) - 4;
            // Two runs of one row never touch.
            if (row === previousRow) {
                expect(start).toBeGreaterThan(previousEnd);
            }
            previousRow = row;
            previousEnd = start + Number(width);
            drawn[row]!.fill(true, start, previousEnd);
        }
        expect(drawn).toEqual(modules);
    });

    it("has a margin of 4 modules, black on white, and no role", () => {
        const svg = formatQrCodeSvg("hi")!;

        expect(svg).toMatch(
            /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 29 29" shape-rendering="crispEdges"><rect width="29" height="29" fill="#ffffff"\/><path fill="#000000" d="M4 4h7v1h-7z/,
        );
        expect(svg).toMatch(/z"\/><\/svg>$/);
        expect(svg).not.toContain("role=");
        expect(svg).not.toContain("<title>");
    });

    it("takes a margin, colors and a level", () => {
        const svg = formatQrCodeSvg({
            text: "hi",
            margin: 0,
            color: "navy",
            backgroundColor: "#eee",
            errorCorrection: "high",
        })!;

        expect(svg).toContain('viewBox="0 0 21 21"');
        expect(svg).toContain('fill="#eee"');
        expect(svg).toContain('<path fill="navy" d="M0 0h7v1h-7z');
        expect(svg).not.toBe(
            formatQrCodeSvg({
                text: "hi",
                margin: 0,
                color: "navy",
                backgroundColor: "#eee",
            }),
        );
    });

    it("draws no background when it is transparent", () => {
        expect(
            formatQrCodeSvg({ text: "hi", backgroundColor: "transparent" }),
        ).not.toContain("<rect");
    });

    it.each(["", " ", "\t\n"])(
        "reads the blank value %j as omitted",
        (blank) => {
            expect(
                formatQrCodeSvg({
                    text: "hi",
                    color: blank,
                    backgroundColor: blank,
                    title: blank,
                }),
            ).toBe(formatQrCodeSvg("hi"));
        },
    );

    it("names the picture with a title", () => {
        const svg = formatQrCodeSvg({ text: "hi", title: "Pay the shop" })!;

        expect(svg).toContain(' role="img"><title>Pay the shop</title><rect');
    });

    it("escapes the title and the colors", () => {
        const svg = formatQrCodeSvg({
            text: "hi",
            title: `</title><script>alert("x")</script> & 'y'`,
            color: '"/><script>',
            backgroundColor: "<red>",
        })!;

        expect(svg).not.toContain("<script");
        expect(svg).toContain(
            "<title>&lt;/title&gt;&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;</title>",
        );
        expect(svg).toContain('<path fill="&quot;/&gt;&lt;script&gt;"');
        expect(svg).toContain('fill="&lt;red&gt;"');
    });

    it("leaves out characters that XML cannot hold", () => {
        const svg = formatQrCodeSvg({
            text: "hi",
            title: "a\u0000b\u000Bc\uD800d\uFFFFe😀\n",
        })!;

        expect(svg).toContain("<title>abcde😀\n</title>");
    });

    it("gives undefined for a text that does not fit", () => {
        expect(formatQrCodeSvg("a".repeat(2954))).toBeUndefined();
    });

    it("takes a margin of 100", () => {
        expect(formatQrCodeSvg({ text: "hi", margin: 100 })).toContain(
            'viewBox="0 0 221 221"',
        );
    });

    it.each([-1, 1.5, 101, 1e308, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws for a margin of %s",
        (margin) => {
            expect(() => formatQrCodeSvg({ text: "hi", margin })).toThrow(
                new RangeError(
                    `formatQrCodeSvg: margin must be a whole number from 0 to 100, received ${margin}`,
                ),
            );
        },
    );

    it.each(["M", "H", "", "toString", null])(
        "throws for an errorCorrection of %j",
        (value) => {
            const errorCorrection = value as QrCodeErrorCorrectionType;
            expect(() =>
                formatQrCodeSvg({ text: "a", errorCorrection }),
            ).toThrow(
                new RangeError(
                    `formatQrCodeSvg: errorCorrection must be "low", "medium", "quartile" or "high", received ${JSON.stringify(value)}`,
                ),
            );
        },
    );
});
