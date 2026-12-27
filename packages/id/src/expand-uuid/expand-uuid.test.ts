import { describe, expect, it } from "vitest";
import { expandUuid } from "./expand-uuid.js";

describe("expandUuid", () => {
    it("reads the short form", () => {
        expect(expandUuid("02p5oQZoHTv0zeY5yG21K3")).toBe(
            "017f22e2-79b0-7cc3-98c4-dc0c0c07398f",
        );
    });

    it.each([
        "",
        "02p5oQZoHTv0zeY5yG21K",
        "02p5oQZoHTv0zeY5yG21K-",
        "z".repeat(22),
        "0".repeat(23),
    ])("gives undefined for %j", (text) => {
        expect(expandUuid(text)).toBeUndefined();
    });
});
