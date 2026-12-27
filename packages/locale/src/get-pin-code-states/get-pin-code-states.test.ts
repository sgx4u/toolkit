import { describe, expect, it } from "vitest";
import { gstinStateNameByCode } from "../data/gstin-state-names.data.js";
import { pinCodeStateCodes } from "../data/pin-code-state-codes.data.js";
import { getPinCodeStates } from "./get-pin-code-states.js";

describe("getPinCodeStates", () => {
    it.each([
        ["110001", ["Delhi"]],
        ["403001", ["Goa"]],
        ["500001", ["Telangana"]],
        [" 560 001 ", ["Karnataka"]],
        ["737101", ["Sikkim"]],
        ["744101", ["Andaman and Nicobar"]],
        ["194101", ["Ladakh"]],
        ["248001", ["Uttarakhand"]],
        ["160017", ["Chandigarh", "Punjab"]],
        ["605001", ["Puducherry", "Tamil Nadu"]],
        ["533464", ["Andhra Pradesh", "Puducherry"]],
        ["396230", ["Dadra and Nagar Haveli and Daman and Diu", "Gujarat"]],
        ["682555", ["Kerala", "Lakshadweep"]],
    ])("reads %j", (text, states) => {
        expect(getPinCodeStates(text)).toEqual(states);
    });

    it.each(["", "070001", "11000", "290001", "900001", "999999"])(
        "gives no state for %j",
        (text) => {
            expect(getPinCodeStates(text)).toEqual([]);
        },
    );

    it("has ranges in order with known codes", () => {
        let previous = 0;
        for (const [first, last, codes] of pinCodeStateCodes) {
            expect(first).toBeGreaterThan(previous);
            expect(last).toBeGreaterThanOrEqual(first);
            for (const code of codes.split(" ")) {
                expect(gstinStateNameByCode[code]).toBeDefined();
            }
            previous = last;
        }
    });
});
