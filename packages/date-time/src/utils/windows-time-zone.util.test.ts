import { describe, expect, it } from "vitest";
import { findWindowsTimeZone } from "./windows-time-zone.util.js";

describe("findWindowsTimeZone", () => {
    it("finds a zone, and nothing for another name", () => {
        expect(findWindowsTimeZone("Romance Standard Time")).toBe(
            "Europe/Paris",
        );
        expect(findWindowsTimeZone("Europe/Paris")).toBeUndefined();
    });
});
