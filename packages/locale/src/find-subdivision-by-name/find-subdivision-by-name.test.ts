import { describe, expect, it } from "vitest";
import { COUNTRIES } from "../data/countries.data.js";
import { subdivisionAliases } from "../data/subdivision-aliases.data.js";
import { getGstStateCode } from "../get-gst-state-code/get-gst-state-code.js";
import { getSubdivision } from "../get-subdivision/get-subdivision.js";
import { getSubdivisions } from "../get-subdivisions/get-subdivisions.js";
import { listGstStates } from "../list-gst-states/list-gst-states.js";
import { toNameKeys } from "../utils/name-key.util.js";
import { findSubdivisionByName } from "./find-subdivision-by-name.js";

const find = (country: string, name: string) =>
    findSubdivisionByName({ country, name })?.code;

describe("findSubdivisionByName", () => {
    it("reads names without case and accents", () => {
        expect(find("US", "NEW YORK")).toBe("US-NY");
        expect(find("IN", "tamil nadu")).toBe("IN-TN");
        expect(find("IN", "Telangana")).toBe("IN-TS");
        expect(find("JP", "Tokyo")).toBe("JP-13");
        expect(find("CA", "Québec")).toBe("CA-QC");
    });

    it("reads names typed with plain letters", () => {
        expect(find("TR", "Adiyaman")).toBe("TR-02");
        expect(find("PL", "Lodz")).toBe("PL-10");
        expect(find("VN", "Dong Nai")).toBe("VN-39");
        expect(find("NO", "Trondelag")).toBe("NO-50");
    });

    it("reads the code too", () => {
        expect(find("US", " ca ")).toBe("US-CA");
        expect(find("USA", "us-ca")).toBe("US-CA");
        expect(find("JP", "13")).toBe("JP-13");
    });

    it.each([
        ["TW", "Chiayi", "TW-CYI"],
        ["TW", "Chiayi County", "TW-CYQ"],
        ["BD", "Barishal", "BD-06"],
        ["BD", "Barishal Division", "BD-A"],
        ["BD", "Moulvibazar", "BD-38"],
        ["BD", "Chapai Nawabganj", "BD-45"],
        ["BD", "Rangamati", "BD-56"],
        ["MA", "Fès", "MA-FES"],
        ["MA", "Fahs-Anjra", "MA-FAH"],
        ["HU", "Csongrád-Csanád", "HU-CS"],
        ["NZ", "Manawatu-Whanganui", "NZ-MWT"],
        ["PA", "Ngabe-Bugle", "PA-NB"],
        ["UG", "Bukwo", "UG-220"],
        ["US", "District of Columbia", "US-DC"],
    ])("reads the current name in %s of %s", (country, name, code) => {
        expect(find(country, name)).toBe(code);
    });

    it("reads short and everyday names", () => {
        expect(find("US", "Washington DC")).toBe("US-DC");
        expect(find("US", "Washington, D.C.")).toBe("US-DC");
        expect(find("US", "Washington")).toBe("US-WA");
        expect(find("KZ", "Karaganda")).toBe("KZ-35");
        expect(find("KZ", "Almaty")).toBe("KZ-75");
        expect(find("UA", "lviv")).toBe("UA-46");
        expect(find("UA", "Kyiv")).toBe("UA-30");
        expect(find("HU", "Csongrad")).toBe("HU-CS");
    });

    it("reads the name of every GST state", () => {
        for (const { code, name } of listGstStates()) {
            const found = find("IN", name);
            // Code 97, Other Territory, is not a state.
            expect([name, found && getGstStateCode(found)]).toEqual([
                name,
                code === "97" ? undefined : code,
            ]);
        }
    });

    it.each([
        ["Orissa", "IN-OD"],
        ["pondicherry", "IN-PY"],
        ["Uttaranchal", "IN-UK"],
        ["New Delhi", "IN-DL"],
        ["NCT of Delhi", "IN-DL"],
        ["National Capital Territory of Delhi", "IN-DL"],
        ["Tamilnadu", "IN-TN"],
        ["Daman & Diu", "IN-DH"],
        ["Dadra and Nagar Haveli", "IN-DH"],
        ["J&K", "IN-JK"],
        ["j & k", "IN-JK"],
        ["A&N", "IN-AN"],
        ["D&D", "IN-DH"],
        ["DNH", "IN-DH"],
        ["DNHDD", "IN-DH"],
        ["TG", "IN-TS"],
        ["Lakshadweep Islands", "IN-LD"],
    ])("reads the earlier, everyday or short Indian name %s", (name, code) => {
        expect(find("IN", name)).toBe(code);
        expect(getGstStateCode(name)).toBe(getGstStateCode(code));
    });

    it("reads every other name as its own part only", () => {
        for (const [code, names] of Object.entries(subdivisionAliases)) {
            const country = code.slice(0, 2);
            for (const name of names) {
                expect([name, find(country, name)]).toEqual([name, code]);
                const keys = toNameKeys(name);
                const others = getSubdivisions(country).filter((subdivision) =>
                    toNameKeys(subdivision.name).some((key) =>
                        keys.includes(key),
                    ),
                );
                expect([name, others]).toEqual([name, []]);
            }
        }
    });

    it("takes the part of the higher level of two with one name", () => {
        expect(getSubdivision("BF-KAD")?.name).toBe(
            getSubdivision("BF-03")?.name,
        );
        expect(getSubdivision("BF-KAD")?.parent).toBe("BF-03");
        expect(find("BF", "Kadiogo")).toBe("BF-03");

        const parts = COUNTRIES.flatMap(({ alpha2 }) =>
            getSubdivisions(alpha2),
        );
        for (const { country, name, parent } of parts) {
            if (parent !== undefined) continue;
            const found = findSubdivisionByName({ country, name });
            expect([country, name, found?.parent]).toEqual([
                country,
                name,
                undefined,
            ]);
        }
    });

    it("takes the first listed of two parts of one level and name", () => {
        const listed = getSubdivisions("EE").filter(
            ({ name }) => name === "Tartu",
        );
        expect(listed.length).toBeGreaterThan(1);
        expect(find("EE", "Tartu")).toBe(listed[0]?.code);
    });

    it("returns undefined for other text", () => {
        expect(find("US", "")).toBeUndefined();
        expect(find("US", "Ontario")).toBeUndefined();
        expect(find("ZZ", "California")).toBeUndefined();
    });

    it.each([
        ["US", "Hawai'i", "US-HI"],
        ["TD", "NDjamena", "TD-ND"],
        ["IT", "LAquila", "IT-AQ"],
        ["YE", "Sanaa", "YE-SN"],
        ["MX", "Mexico City", "MX-CMX"],
        ["ES", "Madrid", "ES-M"],
        ["CO", "Bogota", "CO-DC"],
        ["KE", "Nairobi", "KE-30"],
        ["GB", "Peterborough", "GB-PTE"],
    ])("reads %s %s", (country, name, code) => {
        expect(findSubdivisionByName({ country, name })?.code).toBe(code);
    });

    it("finds every name with an apostrophe however it is typed", () => {
        const named = COUNTRIES.flatMap((country) =>
            getSubdivisions(country.alpha2),
        ).filter((subdivision) => /['’ʻʼ]/.test(subdivision.name));

        expect(named.length).toBeGreaterThan(30);
        for (const { country, name } of named) {
            const exact = findSubdivisionByName({ country, name })?.code;
            expect(exact).toBeDefined();
            for (const mark of ["'", "’", "", " "]) {
                const typed = name.replace(/['’ʻʼ]/g, mark);
                expect([
                    typed,
                    findSubdivisionByName({ country, name: typed })?.code,
                ]).toEqual([typed, exact]);
            }
        }
    });

    it.each([
        ["US", "N.Y.", "US-NY"],
        ["US", "d.c.", "US-DC"],
        ["US", "N. Y", "US-NY"],
        ["US", "US-N.Y.", "US-NY"],
        ["CA", "B.C.", "CA-BC"],
        ["IN", "U.P.", "IN-UP"],
        ["US", "X.Y.", undefined],
        ["US", "Calif.", undefined],
        ["US", ".", undefined],
    ])("reads a code with dots: %s %j", (country, name, code) => {
        expect(findSubdivisionByName({ country, name })?.code).toBe(code);
    });
});
