import { describe, expect, it } from "vitest";
import { isFileName } from "./is-file-name.js";

describe("isFileName", () => {
    it("accepts a plain name on every platform", () => {
        expect(isFileName("report.txt")).toBe(true);
        expect(isFileName(".gitignore")).toBe(true);
        expect(isFileName({ text: "report.txt", platform: "linux" })).toBe(
            true,
        );
    });

    it("rejects empty names, dots, slashes and NUL", () => {
        expect(isFileName("")).toBe(false);
        expect(isFileName(".")).toBe(false);
        expect(isFileName("..")).toBe(false);
        expect(isFileName("a/b")).toBe(false);
        expect(isFileName("a\u0000b")).toBe(false);
    });

    it("applies Windows, macOS and Linux rules", () => {
        expect(isFileName("CON")).toBe(false);
        expect(isFileName("con.txt")).toBe(false);
        expect(isFileName("COM1")).toBe(false);
        expect(isFileName("COM\u00b9")).toBe(false);
        expect(isFileName("file.")).toBe(false);
        expect(isFileName("file ")).toBe(false);
        expect(isFileName("a:b")).toBe(false);
        expect(isFileName({ text: "a:b", platform: "linux" })).toBe(true);
        expect(isFileName({ text: "a:b", platform: "macos" })).toBe(false);
        expect(isFileName({ text: "a:b", platform: "windows" })).toBe(false);
        expect(isFileName({ text: "file.", platform: "linux" })).toBe(true);
        expect(isFileName("a\\b")).toBe(false);
        expect(isFileName({ text: "a\\b", platform: "linux" })).toBe(true);
    });

    it("enforces the platform length limits", () => {
        expect(isFileName("a".repeat(255))).toBe(true);
        expect(isFileName("a".repeat(256))).toBe(false);
        expect(
            isFileName({ text: "\u00e9".repeat(128), platform: "linux" }),
        ).toBe(false);
        expect(
            isFileName({ text: "\u00e9".repeat(127), platform: "linux" }),
        ).toBe(true);
        expect(
            isFileName({ text: "\u00e9".repeat(128), platform: "windows" }),
        ).toBe(true);
        expect(isFileName({ text: "a".repeat(256), platform: "macos" })).toBe(
            false,
        );
        expect(isFileName({ text: "a*b", platform: "windows" })).toBe(false);
        expect(isFileName({ text: "a\u0001b", platform: "windows" })).toBe(
            false,
        );
        expect(isFileName("CONIN$")).toBe(false);
    });

    it("rejects an unknown platform", () => {
        expect(
            isFileName({
                text: "report.txt",
                platform: "amiga" as "linux",
            }),
        ).toBe(false);
    });

    it.each([
        "\u061C",
        "\u200E",
        "\u200F",
        "\u202A",
        "\u202E",
        "\u2066",
        "\u2069",
    ])("refuses the direction character %j on every platform", (character) => {
        const text = `photo${character}gpj.exe`;
        for (const platform of ["windows", "macos", "linux"] as const) {
            expect(isFileName({ text, platform })).toBe(false);
        }
        expect(isFileName(text)).toBe(false);
    });

    it("keeps right-to-left letters and joiners", () => {
        expect(isFileName("\u05E9\u05DC\u05D5\u05DD.txt")).toBe(true);
        expect(isFileName("\u{1F468}\u200D\u{1F469}.png")).toBe(true);
    });
});

describe("isFileName and a device name with spaces", () => {
    it("refuses it for Windows", () => {
        expect(isFileName("CON .txt")).toBe(false);
        expect(isFileName({ text: "nul  .a.b", platform: "windows" })).toBe(
            false,
        );
        expect(isFileName("CON x.txt")).toBe(true);
    });
});
