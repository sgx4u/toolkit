import { describe, expect, it } from "vitest";
import {
    detectParcelCarrier,
    matchesParcelCarrier,
} from "./parcel-tracking.util.js";

describe("parcel tracking helpers", () => {
    it("detects each carrier and rejects empty text", () => {
        expect(detectParcelCarrier("1Z5R89390357567127")).toBe("ups");
        expect(detectParcelCarrier("986578788855")).toBe("fedex");
        expect(detectParcelCarrier("RB123456785US")).toBe("usps");
        expect(detectParcelCarrier("03071790000523483741")).toBe("usps");
        expect(detectParcelCarrier("9261292700768711948021")).toBe("usps");
        expect(detectParcelCarrier("3318810025")).toBe("dhl");
        expect(detectParcelCarrier("")).toBeUndefined();
        expect(detectParcelCarrier(" - ")).toBeUndefined();
    });

    it("matches one named carrier", () => {
        expect(matchesParcelCarrier("986578788855", "fedex")).toBe(true);
        expect(matchesParcelCarrier("986578788855", "ups")).toBe(false);
        expect(matchesParcelCarrier("9261292700768711948021", "usps")).toBe(
            true,
        );
    });
});
