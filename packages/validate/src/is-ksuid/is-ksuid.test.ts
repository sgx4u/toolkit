import { describe, expect, it } from "vitest";
import { isKsuid } from "./is-ksuid.js";

describe("isKsuid", () => {
    it("accepts 27 base62 characters", () => {
        expect(isKsuid("0ujtsYcgvSTl8PAuAdqWYSMnLOv")).toBe(true);
        expect(isKsuid("0ujsswThIGTUYm2K8FjOOfXtY1K")).toBe(true);
    });

    it("rejects a wrong length and empty text", () => {
        expect(isKsuid("0ujtsYcgvSTl8PAuAdqWYSMnLO")).toBe(false);
        expect(isKsuid("")).toBe(false);
    });
});
