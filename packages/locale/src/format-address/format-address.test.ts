import { describe, expect, it } from "vitest";
import { COUNTRIES } from "../data/countries.data.js";
import { getAddressFields } from "../get-address-fields/get-address-fields.js";
import { formatAddress } from "./format-address.js";

describe("formatAddress", () => {
    // Cases of address_formatter_test.cc of libaddressinput, Apache License
    // 2.0, copyright 2014 Google Inc.
    it("agrees with the tests of libaddressinput", () => {
        expect(
            formatAddress({
                country: "NZ",
                street: "Rotopapa\nIrwell 3RD",
                city: "Leeston",
                postalCode: "8704",
            }),
        ).toBe("Rotopapa\nIrwell 3RD\nLeeston 8704");
        const taipei = { country: "TW", postalCode: "106" };
        expect(
            formatAddress({
                ...taipei,
                street: "台灣信義路三段33號",
                region: "台北市",
                city: "大安區",
            }),
        ).toBe("106\n台北市大安區\n台灣信義路三段33號");
        expect(
            formatAddress({
                ...taipei,
                street: "No. 33, Section 3 Xinyi Rd",
                region: "Taipei City",
                city: "Da-an District",
            }),
        ).toBe("No. 33, Section 3 Xinyi Rd\nDa-an District, Taipei City 106");
        const swiss = { country: "CH" };
        expect(formatAddress(swiss)).toBe("");
        expect(formatAddress({ ...swiss, city: "Zurich" })).toBe("Zurich");
        expect(formatAddress({ ...swiss, postalCode: "8001" })).toBe("CH-8001");
        const american = { country: "US" };
        expect(
            formatAddress({ ...american, city: "Los Angeles", region: "CA" }),
        ).toBe("Los Angeles, CA");
        expect(
            formatAddress({
                ...american,
                city: "Los Angeles",
                postalCode: "90291",
            }),
        ).toBe("Los Angeles 90291");
        expect(
            formatAddress({ ...american, region: "CA", postalCode: "90291" }),
        ).toBe("CA 90291");
        expect(
            formatAddress({ country: "AX", city: "City", postalCode: "123" }),
        ).toBe("AX-123 City\nÅLAND");
        expect(formatAddress({ country: "JP", postalCode: "123" })).toBe("123");
        expect(
            formatAddress({ country: "JP", postalCode: "123", isLatin: false }),
        ).toBe("〒123");
        expect(
            formatAddress({
                country: "JP",
                street: "Roppongi Hills\nMori Tower",
                region: "Tokyo",
            }),
        ).toBe("Roppongi Hills\nMori Tower, Tokyo");
        expect(
            formatAddress({
                country: "CI",
                sortingCode: "123",
                street: "456 Main St",
                city: "Yamoussoukro",
            }),
        ).toBe("123 456 Main St Yamoussoukro 123");
        expect(formatAddress({ country: "CI", city: "Yamoussoukro" })).toBe(
            "Yamoussoukro",
        );
    });

    it("writes an Indian address", () => {
        expect(
            formatAddress({
                country: "in",
                recipient: "Asha Rao",
                street: "12 MG Road",
                city: "Pune",
                postalCode: "411001",
                region: "Maharashtra",
                countryName: "India",
            }),
        ).toBe("Asha Rao\n12 MG Road\nPune 411001\nMaharashtra\nIndia");
    });

    it("puts the country first when the largest part is first", () => {
        const address = {
            country: "JP",
            region: "東京都",
            street: "六本木6-10-1",
            postalCode: "106-6108",
            countryName: "日本",
        };
        expect(formatAddress(address)).toBe(
            "日本\n〒106-6108\n東京都\n六本木6-10-1",
        );
        expect(formatAddress({ ...address, isLatin: true })).toBe(
            "六本木6-10-1, 東京都\n106-6108\n日本",
        );
        expect(formatAddress({ country: "JP", countryName: "日本" })).toBe("");
    });

    it("puts the country last when the company is first", () => {
        expect(
            formatAddress({
                country: "FR",
                recipient: "Ada Byron",
                organization: "Example",
                city: "Paris",
                postalCode: "75001",
                countryName: "France",
            }),
        ).toBe("Example\nAda Byron\n75001 Paris\nFrance");
    });

    it("keeps each other field on one line and trims it", () => {
        expect(
            formatAddress({
                country: "GB",
                recipient: " Ada\nByron ",
                street: "\r\n 1 High St \r\n\r\n",
                city: " ",
                postalCode: "SW1A 1AA",
                separator: ", ",
            }),
        ).toBe("Ada Byron, 1 High St, SW1A 1AA");
    });

    it("writes every field a country lists", () => {
        const values = {
            recipient: "nnn",
            organization: "ooo",
            street: "aaa",
            district: "ddd",
            city: "ccc",
            region: "sss",
            postalCode: "zzz",
            sortingCode: "xxx",
        };
        for (const { alpha2 } of COUNTRIES) {
            const text = formatAddress({ country: alpha2, ...values });
            for (const { name } of getAddressFields(alpha2)) {
                expect(text).toContain(values[name]);
            }
        }
    });

    it.each(["AX", "GG", "GI", "JE", "US"])(
        "gives an empty text for a blank address in %s",
        (country) => {
            expect(formatAddress({ country })).toBe("");
            expect(
                formatAddress({ country, city: " ", countryName: "Name" }),
            ).toBe("");
        },
    );

    it.each([
        ["AX", "ÅLAND"],
        ["GG", "GUERNSEY"],
        ["GI", "GIBRALTAR"],
        ["JE", "JERSEY"],
        ["SG", "SINGAPORE"],
    ])("gives an empty text for a field %s does not write", (country) => {
        expect(
            formatAddress({ country, region: "Region", countryName: "Name" }),
        ).toBe("");
    });

    it("keeps the region and postal code of an unknown country", () => {
        const address = {
            recipient: "Ada Byron",
            street: "1 High St",
            city: "London",
            postalCode: "SW1A 1AA",
        };
        expect(formatAddress({ ...address, country: "UK" })).toBe(
            "Ada Byron\n1 High St\nLondon SW1A 1AA",
        );
        expect(
            formatAddress({
                country: "USA",
                city: "Austin",
                region: "TX",
                postalCode: "78701",
            }),
        ).toBe("Austin, TX 78701");
    });

    it("leaves a postal code out where a country has none", () => {
        expect(
            formatAddress({ country: "AO", city: "Luanda", postalCode: "1" }),
        ).toBe("Luanda");
    });

    it("keeps the place name that a format always writes", () => {
        expect(formatAddress({ country: "GG", street: "1 High St" })).toBe(
            "1 High St\nGUERNSEY",
        );
    });
});
