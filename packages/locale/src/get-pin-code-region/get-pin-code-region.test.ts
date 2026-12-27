import { describe, expect, it } from "vitest";
import { getPinCodeRegion } from "./get-pin-code-region.js";

describe("getPinCodeRegion", () => {
    it.each([
        ["110001", "Northern", "Delhi"],
        ["200000", "Northern", "Uttar Pradesh and Uttarakhand"],
        ["290000", "Northern", undefined],
        ["340000", "Western", "Rajasthan"],
        ["350 001", "Western", undefined],
        [" 560001 ", "Southern", "Karnataka"],
        ["500001", "Southern", "Telangana"],
        ["515001", "Southern", "Andhra Pradesh"],
        ["403001", "Western", "Maharashtra"],
        ["700001", "Eastern", "West Bengal"],
        ["850000", "Eastern", "Bihar and Jharkhand"],
        ["900000", "Army Postal Service", "Army Postal Service"],
    ])("reads %j", (text, region, circle) => {
        expect(getPinCodeRegion(text)).toEqual({ region, circle });
    });

    it.each(["", "070001", "700-001", "11000", "1100011"])(
        "rejects %j",
        (text) => {
            expect(getPinCodeRegion(text)).toBeUndefined();
        },
    );
});
