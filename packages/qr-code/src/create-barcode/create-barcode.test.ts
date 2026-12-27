import { describe, expect, it } from "vitest";
import { createBarcode } from "./create-barcode.js";
import type { BarcodeFormatType } from "./create-barcode.type.js";

/** The modules as text, 1 for a dark one. */
function draw(text: string, format: BarcodeFormatType): string | undefined {
    return createBarcode({ text, format })?.modules.map(Number).join("");
}

/** The 128 characters of ASCII. */
function listAscii(): string[] {
    return Array.from({ length: 128 }, (_, code) => String.fromCharCode(code));
}

/** The numbers from 0, each with two digits. */
function listNumbers(count: number): string[] {
    return Array.from({ length: count }, (_, value) =>
        String(value).padStart(2, "0"),
    );
}

/** The 32 bit FNV-1a hash of a text, as hex. */
function digest(text: string): string {
    let hash = 0x811c9dc5;
    for (const character of text) {
        hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193) >>> 0;
    }

    return hash.toString(16).padStart(8, "0");
}

describe("createBarcode", () => {
    // Each of these was read back with ZXing, a scanner library.
    it.each([
        [
            "ean13",
            "4006381333931",
            "10100011010100111010111101111010001001011001101010100001010000101000010111010010000101100110101",
        ],
        [
            "ean8",
            "96385074",
            "1010001011010111101111010110111010101001110111001010001001011100101",
        ],
        [
            "upca",
            "036000291452",
            "10100011010111101010111100011010001101000110101010110110011101001100110101110010011101101100101",
        ],
        [
            "itf14",
            "15400141288763",
            "101011100010100010111010101110001000111010001011101110100010001011101011100010001110101000111011101010111000100010001110001110101011101",
        ],
        [
            "code39",
            "AB-1",
            "10001011101110101110101000101110101110100010111010001010111011101110100010101110100010111011101",
        ],
        [
            "code128",
            "Ab12345\n",
            "110100100001010001100010010000110100111001101011101111011101101110101110110001110101111010000110010110110001101100011101011",
        ],
    ] as const)("draws %s", (format, text, modules) => {
        expect(draw(text, format)).toBe(modules);
        expect(createBarcode({ text, format })).toMatchObject({ format, text });
    });

    // Every code in these digests was read back with ZXing.
    it.each([
        [
            "code128",
            listAscii().map((character) => `xy${character}z`),
            "3a68648b",
        ],
        ["code128", listNumbers(100).map((pair) => `${pair}99`), "8fd3ad09"],
        [
            "code39",
            Array.from("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%"),
            "de7dcf48",
        ],
        [
            "ean13",
            listNumbers(10).map((n) => `${n.slice(1)}12345678901`),
            "2cfe8112",
        ],
        ["ean8", ["0123456", "7890123"], "8ef09c8f"],
        ["upca", ["01234567890", "98765432109"], "9a259d65"],
        ["itf14", ["0123456789012", "9876543210987"], "c4ce75a9"],
    ] as const)("draws every character of %s", (format, texts, expected) => {
        const drawn = texts.map((text) => draw(text, format)).join("\n");
        expect(digest(drawn)).toBe(expected);
    });

    it("adds a missing check digit and refuses a wrong one", () => {
        const cases = {
            ean13: "4006381333931",
            ean8: "96385074",
            upca: "036000291452",
            itf14: "15400141288763",
        } as const;
        for (const [name, text] of Object.entries(cases)) {
            const format = name as keyof typeof cases;
            const short = text.slice(0, -1);
            expect(createBarcode({ text: short, format })?.text).toBe(text);
            const wrong = short + ((Number(text.at(-1)) + 1) % 10);
            for (const other of [wrong, short.slice(1), `${text}0`, "", "x"]) {
                expect(createBarcode({ text: other, format })).toBeUndefined();
            }
        }
    });

    it("refuses characters a format does not have", () => {
        expect(createBarcode("café")).toBeUndefined();
        expect(createBarcode("")).toBeUndefined();
        expect(createBarcode({ text: "ab", format: "code39" })).toBeUndefined();
    });

    it("packs digits in pairs, and takes the shortest way", () => {
        // Start, content, check digit and stop, 11 modules each and 2 more.
        const count = (text: string): number =>
            (createBarcode(text)!.modules.length - 2) / 11;
        expect(count("12345678")).toBe(4 + 3);
        expect(count("1234567")).toBe(5 + 3);
        expect(count("AB12")).toBe(4 + 3);
        expect(count("AB123456")).toBe(2 + 1 + 3 + 3);
        expect(count("A\tb")).toBe(2 + 1 + 1 + 3);
        // Two switches around the tab, where a shift symbol would take one.
        expect(count("ab\tcd")).toBe(5 + 2 + 3);
    });

    it("refuses a format that is none of its own", () => {
        for (const format of ["qr", "toString", ""]) {
            expect(() =>
                createBarcode({
                    text: "1",
                    format: format as BarcodeFormatType,
                }),
            ).toThrow(
                new RangeError(
                    `createBarcode: format must be one of code128, code39, ean13, ean8, upca, itf14, received ${JSON.stringify(format)}`,
                ),
            );
        }
    });
});
