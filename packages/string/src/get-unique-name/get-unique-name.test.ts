import { describe, expect, it } from "vitest";
import { getUniqueName } from "./get-unique-name.js";

describe("getUniqueName", () => {
    it("returns the name or the lowest free number", () => {
        expect(getUniqueName({ name: "Report", taken: [] })).toBe("Report");
        expect(getUniqueName({ name: "Report", taken: ["Report"] })).toBe(
            "Report (2)",
        );
        expect(
            getUniqueName({
                name: "Report",
                taken: ["Report", "Report (2)"],
            }),
        ).toBe("Report (3)");
    });

    it("increments an existing numbered suffix", () => {
        expect(
            getUniqueName({ name: "Report (2)", taken: ["Report (2)"] }),
        ).toBe("Report (3)");
    });

    it("keeps an extension and can use a slug suffix", () => {
        expect(
            getUniqueName({
                name: "photo.png",
                taken: ["photo.png"],
                keepExtension: true,
            }),
        ).toBe("photo (2).png");
        expect(
            getUniqueName({
                name: "report",
                taken: ["report"],
                suffix: "-{n}",
            }),
        ).toBe("report-2");
    });

    it("can compare without regard to case", () => {
        expect(
            getUniqueName({
                name: "Report",
                taken: ["report"],
                ignoreCase: true,
            }),
        ).toBe("Report (2)");
    });

    it("does not change a frozen taken list", () => {
        const taken = Object.freeze(["Report"]);
        expect(getUniqueName({ name: "Report", taken })).toBe("Report (2)");
        expect(taken).toEqual(["Report"]);
    });

    it("counts on from a final number that has the shape of the suffix", () => {
        expect(
            getUniqueName({
                name: "trip-2026",
                taken: ["trip-2026"],
                suffix: "-{n}",
            }),
        ).toBe("trip-2027");
    });

    it("keeps a number that is too long to count on from", () => {
        const name = "Scan (9007199254740991)";
        expect(getUniqueName({ name, taken: [name] })).toBe(`${name} (2)`);
    });

    it("uses the default for a suffix without a place for the number", () => {
        expect(
            getUniqueName({ name: "a", taken: ["a"], suffix: " copy" }),
        ).toBe("a (2)");
    });

    it.each([
        [".env", ".env (2)"],
        ["notes.", "notes. (2)"],
    ])("finds no extension in %s", (name, expected) => {
        expect(
            getUniqueName({ name, taken: [name], keepExtension: true }),
        ).toBe(expected);
    });

    it("tells case apart and takes no extension by default", () => {
        expect(getUniqueName({ name: "A", taken: ["a"] })).toBe("A");
        expect(getUniqueName({ name: "a.png", taken: ["a.png"] })).toBe(
            "a.png (2)",
        );
    });
});

describe("getUniqueName zero padding", () => {
    it.each([
        ["img-007", ["img-007"], "img-008"],
        ["img-007", ["img-007", "img-008"], "img-009"],
        ["img-099", ["img-099"], "img-100"],
        ["report-2026-12-01", ["report-2026-12-01"], "report-2026-12-02"],
    ])("keeps the width of %s", (name, taken, expected) => {
        expect(getUniqueName({ name, taken, suffix: "-{n}" })).toBe(expected);
    });

    it("compares the numbered names without regard to case too", () => {
        expect(
            getUniqueName({
                name: "Report",
                taken: ["REPORT", "report (2)"],
                ignoreCase: true,
            }),
        ).toBe("Report (3)");
    });
});
