import { describe, expect, it } from "vitest";
import { parseAcceptLanguage } from "./parse-accept-language.js";

describe("parseAcceptLanguage", () => {
    it("allows spaces or tabs around = in q", () => {
        for (const header of ["en;q =0.9", "en;q = 0.9", "en;q\t=0.9"]) {
            expect(parseAcceptLanguage(header)).toEqual([
                { tag: "en", quality: 0.9 },
            ]);
        }
        expect(parseAcceptLanguage("en;qs=0.9")).toEqual([]);
    });

    it("passes over a trailing ;", () => {
        expect(parseAcceptLanguage("en;, fr;q=0.5 ; ;")).toEqual([
            { tag: "en", quality: 1 },
            { tag: "fr", quality: 0.5 },
        ]);
    });

    it("passes over an empty parameter, as parseAcceptHeader does", () => {
        expect(parseAcceptLanguage("en;;q=0.5")).toEqual([
            { tag: "en", quality: 0.5 },
        ]);
    });

    it("drops a range with a parameter other than q", () => {
        expect(parseAcceptLanguage("en;level=1;q=0.5, fr;q=0.5;a=1")).toEqual(
            [],
        );
    });

    it("reads long malformed headers in linear time", () => {
        for (const header of [
            `en${" ".repeat(100_000)}x`,
            `en${";".repeat(100_000)}x`,
            `en;q${" ".repeat(100_000)}x`,
            "a-".repeat(50_000),
        ]) {
            const started = performance.now();
            expect(parseAcceptLanguage(header)).toEqual([]);
            expect(performance.now() - started).toBeLessThan(1000);
        }
    });

    it("reads the qualities 0. and 1.", () => {
        expect(parseAcceptLanguage("en;q=1., fr;q=0.")).toEqual([
            { tag: "en", quality: 1 },
        ]);
    });

    it("reads a quality with no leading 0, as parseAcceptHeader does", () => {
        expect(parseAcceptLanguage("en;q=.5, fr;q=.")).toEqual([
            { tag: "en", quality: 0.5 },
        ]);
    });

    it("sorts by quality and keeps header order on ties", () => {
        expect(parseAcceptLanguage("en-US,en;q=0.9,fr;q=0.8")).toEqual([
            { tag: "en-US", quality: 1 },
            { tag: "en", quality: 0.9 },
            { tag: "fr", quality: 0.8 },
        ]);
        expect(parseAcceptLanguage("en;q=0.9, fr;q=0.9")).toEqual([
            { tag: "en", quality: 0.9 },
            { tag: "fr", quality: 0.9 },
        ]);
        expect(parseAcceptLanguage("EN-us")).toEqual([
            { tag: "EN-us", quality: 1 },
        ]);
        expect(parseAcceptLanguage("*")).toEqual([{ tag: "*", quality: 1 }]);
    });

    it("drops q=0 and malformed entries", () => {
        expect(parseAcceptLanguage("en;q=0")).toEqual([]);
        expect(parseAcceptLanguage("en;q=1.5")).toEqual([]);
        expect(parseAcceptLanguage("en;q=abc")).toEqual([]);
        expect(parseAcceptLanguage("en_US")).toEqual([]);
        expect(parseAcceptLanguage("123")).toEqual([]);
        expect(parseAcceptLanguage("")).toEqual([]);
    });
});
