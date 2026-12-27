import { describe, expect, it } from "vitest";
import { districtNames } from "../data/district-names.data.js";
import { pinCodeDistrictNames } from "../data/pin-code-districts.data.js";
import { listGstStates } from "../list-gst-states/list-gst-states.js";
import { listDistricts } from "./list-districts.js";

describe("listDistricts", () => {
    it.each(["Goa", "goa", " GA ", "IN-GA", "30", "Goa State"])(
        "reads the state %j",
        (state) => {
            expect(listDistricts(state)).toEqual([
                "Kushavati",
                "North Goa",
                "South Goa",
            ]);
        },
    );

    it.each([
        ["Rajasthan", 41],
        ["Uttar Pradesh", 75],
        ["Maharashtra", 36],
        ["Puducherry", 4],
    ])("lists the districts of %s", (state, count) => {
        expect(listDistricts(state)).toHaveLength(count);
    });

    it("gives current names", () => {
        const names = listDistricts("MH");

        expect(names).toContain("Chhatrapati Sambhajinagar");
        expect(names).toContain("Ahilyanagar");
        expect(names).not.toContain("Aurangabad");
        expect(listDistricts("Bihar")).toContain("Aurangabad");
    });

    it("gives the same list for codes 25 and 26", () => {
        expect(listDistricts("25")).toEqual(listDistricts("26"));
        expect(listDistricts("25")).toHaveLength(3);
    });

    it.each(["", "Bengaluru", "97", "28", "99"])(
        "gives no district for %j",
        (state) => {
            expect(listDistricts(state)).toEqual([]);
        },
    );

    it("gives a new list", () => {
        listDistricts("Goa").pop();

        expect(listDistricts("Goa")).toHaveLength(3);
    });

    it("has districts of every state but Other Territory", () => {
        for (const { code } of listGstStates()) {
            expect(listDistricts(code).length > 0).toBe(code !== "97");
        }
    });

    it("has each name once, in the order of the names", () => {
        for (const names of Object.values(districtNames)) {
            const list = names.split("|");

            expect(new Set(list).size).toBe(list.length);
            expect(list).toEqual(
                [...list].sort((first, second) =>
                    first.localeCompare(second, "en"),
                ),
            );
        }
    });

    it("has every district of a PIN code but the abolished Shahdara", () => {
        const missing = pinCodeDistrictNames.flatMap(([code, names]) =>
            names
                .split("|")
                .filter((name) => !listDistricts(code).includes(name)),
        );

        expect(missing).toEqual(["Shahdara"]);
    });
});
