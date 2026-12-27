import { describe, expect, it } from "vitest";
import { toFilename } from "./to-filename.js";

describe("toFilename", () => {
    it("replaces reserved and control characters and collapses each run", () => {
        expect(toFilename("report.txt")).toBe("report.txt");
        expect(toFilename("a<b>c")).toBe("a-b-c");
        expect(toFilename("a<<b")).toBe("a-b");
        expect(toFilename("a/b\\c")).toBe("a-b-c");
        expect(toFilename("a\u0000b")).toBe("a-b");
        expect(toFilename("my--file")).toBe("my--file");
    });

    it("trims trailing dots and spaces and replaces an empty result", () => {
        expect(toFilename("file.")).toBe("file");
        expect(toFilename("file ")).toBe("file");
        expect(toFilename("file. ")).toBe("file");
        expect(toFilename("...")).toBe("_");
        expect(toFilename("")).toBe("_");
        expect(toFilename(".gitignore")).toBe(".gitignore");
    });

    it("suffixes Windows reserved device names, including an extension", () => {
        expect(toFilename("CON")).toBe("CON_");
        expect(toFilename("con.txt")).toBe("con_.txt");
        expect(toFilename("Con.Txt")).toBe("Con_.Txt");
        expect(toFilename("PRN")).toBe("PRN_");
        expect(toFilename("AUX")).toBe("AUX_");
        expect(toFilename("NUL")).toBe("NUL_");
        expect(toFilename("COM1")).toBe("COM1_");
        expect(toFilename("COM10")).toBe("COM10");
        expect(toFilename("LPT3.doc")).toBe("LPT3_.doc");
        expect(toFilename("AUX.")).toBe("AUX_");
        expect(toFilename("COM¹")).toBe("COM¹_");
    });

    it("limits the grapheme length and repairs a reserved slice", () => {
        expect(toFilename({ text: "CON", maximumBytes: 3 })).toBe("CO_");
        expect(toFilename({ text: "hello.txt", replacement: "_" })).toBe(
            "hello.txt",
        );
        expect(toFilename({ text: "a<>b", replacement: "<" })).toBe("ab");
        expect(toFilename({ text: "a", maximumBytes: 0 })).toBe("a");
        expect(toFilename({ text: "a", maximumBytes: Number.NaN })).toBe("a");
        expect(toFilename({ text: "ab", maximumBytes: 1.9 })).toBe("a");
    });

    it.each([
        { input: "", expected: "_" },
        { input: "👨‍👩‍👧", expected: "👨\u200d👩\u200d👧" },
        { input: "e\u0301", expected: "e\u0301" },
        { input: "مرحبا", expected: "مرحبا" },
        { input: "你好", expected: "你好" },
        { input: "\uD800", expected: "\uD800" },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(toFilename(input)).toBe(expected);
    });

    it.each([
        { text: "name?", maximumBytes: undefined, expected: "name-" },
        { text: "abcdefghij", maximumBytes: 5, expected: "abcde" },
        { text: "ab. cde", maximumBytes: 3, expected: "ab" },
        { text: "CONSOLE", maximumBytes: 3, expected: "CO_" },
        { text: "a.b", maximumBytes: 3, expected: "a.b" },
        { text: "CON.txt", maximumBytes: undefined, expected: "CON_.txt" },
    ])(
        "returns $expected for a length case",
        ({ text, maximumBytes, expected }) => {
            expect(
                toFilename(
                    maximumBytes === undefined ? text : { text, maximumBytes },
                ),
            ).toBe(expected);
        },
    );

    it("returns an underscore when the cut keeps only dots", () => {
        expect(toFilename({ text: "..abc", maximumBytes: 2 })).toBe("_");
    });

    it("adds the replacement to a reserved device name", () => {
        expect(toFilename({ text: "con.txt", replacement: "_" })).toBe(
            "con_.txt",
        );
    });

    it.each([
        {
            text: "quarterly-report.pdf",
            maximumBytes: 11,
            expected: "quarter.pdf",
        },
        {
            text: "CONSOLE.txt",
            maximumBytes: 7,
            expected: "CO_.txt",
        },
        {
            text: "abc.longextension",
            maximumBytes: 5,
            expected: "abc.l",
        },
        { text: "éé.txt", maximumBytes: 7, expected: "é.txt" },
        { text: "éé", maximumBytes: 4, expected: "é" },
        { text: "😀.txt", maximumBytes: 5, expected: "_.txt" },
    ])("counts UTF-8 bytes", ({ text, maximumBytes, expected }) => {
        expect(toFilename({ text, maximumBytes })).toBe(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "report.txt",
            replacement: "-",
            maximumBytes: 255,
        });
        expect(toFilename(input)).toBe("report.txt");
        expect(input).toEqual({
            text: "report.txt",
            replacement: "-",
            maximumBytes: 255,
        });
    });

    it("finishes a long reserved run quickly", () => {
        const start = performance.now();
        expect(toFilename("<".repeat(100_000) + "a")).toBe("-a");
        expect(performance.now() - start).toBeLessThan(3000);
    });
});

describe("toFilename invisible characters", () => {
    it("removes them", () => {
        expect(toFilename("photo\u202Egpj.exe")).toBe("photogpj.exe");
        expect(toFilename("\u2066a\u2069\u200f\u061c.txt")).toBe("a.txt");
        expect(toFilename("CO\u200eN")).toBe("CON_");
        expect(toFilename({ text: "a/b", replacement: "\u202E_" })).toBe("a_b");
        expect(toFilename("a\u200b\u00adb\ufeff\u2060.txt")).toBe("ab.txt");
        expect(toFilename("\u3164\u200b")).toBe("_");
    });

    it("leaves no joiner, space or period where the name is cut", () => {
        const text = "می\u200cخواهم.txt";

        expect(toFilename({ text, maximumBytes: 11 })).toBe("می.txt");
        expect(toFilename({ text: "می\u200cخواهم", maximumBytes: 7 })).toBe(
            "می",
        );
        expect(toFilename({ text: "my file name.txt", maximumBytes: 12 })).toBe(
            "my file.txt",
        );
        expect(toFilename("\u200c")).toBe("_");
        expect(toFilename({ text: "  name.txt", maximumBytes: 6 })).toBe(
            "_.txt",
        );
    });
});
