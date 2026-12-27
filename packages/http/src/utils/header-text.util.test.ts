import { describe, expect, it } from "vitest";
import {
    decodeExtendedText,
    encodeExtendedText,
    hasControlCharacter,
    isToken,
    quoteText,
    readParameters,
    readQuality,
    splitUnquoted,
    unquote,
} from "./header-text.util.js";

describe("header text", () => {
    it("tells a token and a control character", () => {
        expect(isToken("X-Test_1.0")).toBe(true);
        expect(isToken("a b")).toBe(false);
        expect(isToken("")).toBe(false);
        expect(hasControlCharacter("a\r\nb")).toBe(true);
        expect(hasControlCharacter("a\tb é")).toBe(false);
    });

    it("splits outside quoted strings only", () => {
        expect(splitUnquoted('a="x;y";b="\\";";c', ";")).toEqual([
            'a="x;y"',
            'b="\\";"',
            "c",
        ]);
        expect(splitUnquoted('a=5";b=1', ";")).toEqual(['a=5"', "b=1"]);
    });

    it("quotes and unquotes", () => {
        expect(unquote(quoteText('a"b\\c'))).toBe('a"b\\c');
        expect(unquote("plain")).toBe("plain");
    });

    it("reads a quality from 0 to 1", () => {
        expect(
            ["0", "1", "0.", "1.000", ".5", "0.125"].map(readQuality),
        ).toEqual([0, 1, 0, 1, 0.5, 0.125]);
        for (const text of [
            "",
            ".",
            "1.5",
            "2",
            "00.5",
            "0.1234",
            "-0",
            "1e0",
        ]) {
            expect(readQuality(text)).toBeUndefined();
        }
    });

    it("reads parameters", () => {
        expect(
            readParameters([' Q="1" ', "q=2", "flag", "a b=1", "__proto__=x"]),
        ).toEqual(
            Object.fromEntries([
                ["q", "1"],
                ["__proto__", "x"],
            ]),
        );
    });

    it("encodes and decodes an extended value", () => {
        expect(encodeExtendedText("€ (1)'*")).toBe(
            "UTF-8''%E2%82%AC%20%281%29%27%2A",
        );
        expect(decodeExtendedText("UTF-8''%E2%82%AC")).toBe("€");
        expect(decodeExtendedText("iso-8859-1'en'%A3")).toBe("£");
        expect(decodeExtendedText("UTF-8''%E2%82")).toBeUndefined();
        expect(decodeExtendedText("UTF-8''%zz")).toBeUndefined();
        expect(decodeExtendedText("nope''a")).toBeUndefined();
        expect(decodeExtendedText("plain")).toBeUndefined();
    });

    it("decodes an extended value of millions of characters", () => {
        const text = "a".repeat(10_000_000);

        expect(decodeExtendedText(`UTF-8''${text}`)).toHaveLength(text.length);
    });
});
