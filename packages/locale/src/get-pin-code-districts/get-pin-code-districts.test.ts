import { describe, expect, it } from "vitest";
import { gstinStateNameByCode } from "../data/gstin-state-names.data.js";
import {
    pinCodeDistrictNames,
    pinCodeDistrictRuns,
} from "../data/pin-code-districts.data.js";
import { getPinCodeStates } from "../get-pin-code-states/get-pin-code-states.js";
import { getPinCodeDistricts } from "./get-pin-code-districts.js";

describe("getPinCodeDistricts", () => {
    it.each([
        ["110001", "New Delhi", "Delhi"],
        ["400001", "Mumbai", "Maharashtra"],
        [" 560 001 ", "Bengaluru Urban", "Karnataka"],
        ["600001", "Chennai", "Tamil Nadu"],
        ["700001", "Kolkata", "West Bengal"],
        ["516001", "Y.S.R. Kadapa", "Andhra Pradesh"],
        ["737101", "Gangtok", "Sikkim"],
        ["682555", "Lakshadweep District", "Lakshadweep"],
    ])("reads %j", (text, district, stateName) => {
        expect(getPinCodeDistricts(text)).toEqual([{ district, stateName }]);
    });

    it("puts the district with the most post offices first", () => {
        expect(getPinCodeDistricts("396230")).toEqual([
            {
                district: "Dadra and Nagar Haveli",
                stateName: "Dadra and Nagar Haveli and Daman and Diu",
            },
            { district: "Valsad", stateName: "Gujarat" },
        ]);
    });

    it("orders districts with as many post offices by name", () => {
        expect(
            getPinCodeDistricts("533464").map(({ district }) => district),
        ).toEqual([
            "Kakinada",
            "Dr. B.R. Ambedkar Konaseema",
            "East Godavari",
            "Yanam",
        ]);
    });

    it.each(["", "070001", "56000", "5600011", "56-0001", "abcdef"])(
        "gives no district for the text %j",
        (text) => {
            expect(getPinCodeDistricts(text)).toEqual([]);
        },
    );

    it.each(["290001", "560000", "560999", "900001", "900099", "999999"])(
        "gives no district for the unknown or Army PIN code %j",
        (text) => {
            expect(getPinCodeDistricts(text)).toEqual([]);
        },
    );

    it.each([
        ["799001", "Tripura"],
        ["504346", "Telangana"],
    ])(
        "gives no district for %s, whose rows name another state",
        (text, state) => {
            expect(getPinCodeStates(text)).toEqual([state]);
            expect(getPinCodeDistricts(text)).toEqual([]);
        },
    );

    it("gives new objects", () => {
        getPinCodeDistricts("560001")[0]!.district = "Changed";

        expect(getPinCodeDistricts("560001")[0]!.district).toBe(
            "Bengaluru Urban",
        );
    });

    it("agrees with the states of the first three digits", () => {
        let count = 0;
        for (const prefix of Object.keys(pinCodeDistrictRuns)) {
            const states = getPinCodeStates(`${prefix}001`);
            for (let suffix = 0; suffix < 1000; suffix += 1) {
                const districts = getPinCodeDistricts(
                    `${prefix}${String(suffix).padStart(3, "0")}`,
                );
                if (districts.length === 0) continue;

                count += 1;
                for (const { district, stateName } of districts) {
                    expect(district).toBeTruthy();
                    expect(states).toContain(stateName);
                }
            }
        }

        expect(count).toBe(19_478);
    }, 60_000);

    it("has a district table with known state codes", () => {
        for (const [code] of pinCodeDistrictNames) {
            expect(gstinStateNameByCode[code]).toBeDefined();
        }
    });
});
