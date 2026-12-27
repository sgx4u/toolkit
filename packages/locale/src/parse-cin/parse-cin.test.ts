import { describe, expect, it } from "vitest";
import { parseCin } from "./parse-cin.js";

describe("parseCin", () => {
    it("reads the parts", () => {
        expect(parseCin(" l17110mh1973plc019786 ")).toEqual({
            cin: "L17110MH1973PLC019786",
            isListed: true,
            industryCode: "17110",
            stateCode: "MH",
            stateName: "Maharashtra",
            incorporationYear: 1973,
            companyType: "PLC",
            registrationNumber: "019786",
        });
    });

    it.each([
        ["L27106CT1999PLC013756", "Chhattisgarh", "PLC"],
        ["L27203OR1981GOI000920", "Odisha", "GOI"],
        ["U72900UR2020FTC010765", "Uttarakhand", "FTC"],
        ["U45201TZ1964PTC000524", "Tamil Nadu", "PTC"],
        [
            "U65100DN2022PLN005712",
            "Dadra and Nagar Haveli and Daman and Diu",
            "PLN",
        ],
        ["U22191UT2023PTC016374", "Uttarakhand", "PTC"],
        ["L64990UW1978PLC249903", "Uttar Pradesh", "PLC"],
        ["U25990MR2026PTC478614", "Maharashtra", "PTC"],
        ["U46207ME2026PTC473689", "Maharashtra", "PTC"],
        ["U46593WR2026PTC293844", "West Bengal", "PTC"],
        ["U21014TG1998FLC029285", "Telangana", "FLC"],
    ])("reads %j", (text, stateName, companyType) => {
        expect(parseCin(text)).toMatchObject({
            isListed: text.startsWith("L"),
            stateName,
            companyType,
        });
    });

    it("reads a CIN whose state letters it does not know", () => {
        expect(parseCin("L17110XX1973PLC019786")).toMatchObject({
            stateCode: "XX",
            stateName: undefined,
            companyType: "PLC",
        });
    });

    it.each([
        "",
        "X17110MH1973PLC019786",
        "L17110MH1973XYZ019786",
        "L17110MH0973PLC019786",
        "L17110MH1973PLC01978",
        "L17110MH1973PLC0197860",
        "AAB-6661",
    ])("rejects %j", (text) => {
        expect(parseCin(text)).toBeUndefined();
    });

    it.each([
        [1799, undefined],
        [1800, 1800],
        [2099, 2099],
        [2100, undefined],
    ])("reads the year %i as %s", (year, expected) => {
        expect(parseCin(`L17110MH${year}PLC019786`)?.incorporationYear).toBe(
            expected,
        );
    });
});

describe("parseCin kinds of company", () => {
    it.each(["OPC", "NPL", "SGC", "GAP", "GAT", "ULL", "ULT"])(
        "reads %s",
        (companyType) => {
            const cin = `U72900MH2010${companyType}123456`;

            expect(parseCin(cin)).toMatchObject({ companyType });
        },
    );
});
