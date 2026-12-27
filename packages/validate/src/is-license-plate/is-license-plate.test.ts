import { describe, expect, it } from "vitest";
import { listLicensePlateCountries } from "../list-license-plate-countries/list-license-plate-countries.js";
import { isLicensePlate } from "./is-license-plate.js";

/** Accepted and refused plates of every country the check knows. */
const samples: [string, string[], string[]][] = [
    [
        "AL",
        ["AB 123 CD", "AB123CD", "AB 123 T", "AB R 123"],
        ["AB 12 CD", "A 123 CD"],
    ],
    [
        "AR",
        ["AB 123 CD", "AB123CD", "AB-123-CD", "ABC 123", "ABC-123", "ABC123"],
        ["AB 1234 CD", "ABCD 123"],
    ],
    [
        "BR",
        ["ABC1D23", "ABC 1D23", "ABC-1234", "ABC1234"],
        ["AB-1234", "ABC1DD3"],
    ],
    [
        "CZ",
        ["1A2 3456", "1A23456", "1AB 2345", "EL 001AA", "5T8-1234"],
        ["1G2 3456", "1A2  3456", "1A2 3456 "],
    ],
    [
        "DE",
        [
            "B-AB 1234",
            "B AB 1234",
            "BAB1234",
            "mü ab 123",
            "M-AB 123E",
            "DT-A 1",
            "LK-AB 12",
            "MÜL-A 123",
            "BEL-AB 12",
            "STO-X 7",
            "ZS-AA 100",
        ],
        ["B-AB 12345", "QQQ-A 1"],
    ],
    ["ES", ["1234 BBB", "1234BBB", "9999-ZZZ"], ["1234 ABC", "123 BBB"]],
    [
        "FI",
        ["ABC-123", "ABC 123", "ABC123", "ÅBÖ-12", "ÅBÖ-123"],
        ["ABC-12345", "ABC12345", "AB\t123", "AB\n123"],
    ],
    ["FR", ["AA-123-AA", "aa 123 aa", "AB123CD"], ["AI-123-AA", "AA-1234-AA"]],
    ["GB", ["AB51 DVL", "ab51dvl", "Y541 BCY"], ["IQ51 DVL", "AB51-DVL"]],
    [
        "HU",
        [
            "AA AB-123",
            "AA AB 123",
            "AAAB-123",
            "AAAB123",
            "AA:AB-123",
            "ABC-123",
            "ABC 123",
            "ABC123",
        ],
        ["AAAB-000", "ABC-000", "AAAAB-123", "AAAB-1234"],
    ],
    [
        "IE",
        ["131-D-12345", "231 D 56789", "11-KE-1"],
        ["131-XX-1", "131-D-1234567"],
    ],
    [
        "IN",
        [
            "MH 12 AB 1234",
            "mh12ab1234",
            "DL 1C AB 1234",
            "MH12ABC1234",
            "22 BH 1234 AA",
            "22bh1234aa",
            "22 BH 1234 A",
        ],
        [
            "123",
            "22 BH 1234",
            "22 BH 1234 AAA",
            "MH12ABCD1234",
            "MH12ABCDEFGH1234",
            " MH 12 AB 1234",
            "MH 12 AB 1234\n",
        ],
    ],
    ["IT", ["AA 000 AA", "ZZ999ZZ", "AB-123-CD"], ["AO 123 AA", "AA 0000 AA"]],
    [
        "LI",
        ["FL 12345", "FL-1", "FL12345", "FL 101 U", "FL 612 Z"],
        ["FL 123456", "CH 12345"],
    ],
    [
        "NL",
        ["99-XXX-9", "X-999-XX", "XX9999", "GB-001-B"],
        ["999999", "XXXXXX"],
    ],
    [
        "PK",
        ["ABC-123", "AB 123", "LEA 1234", "LEL 06 4520", "LEL-06-4520"],
        ["123-ABC", "ABC 12", "LEL 064 520"],
    ],
    [
        "PT",
        ["AA 00 AA", "AA-00-AA", "00-AA-00", "AA·00·00"],
        ["AA!00!00", "AA 000 AA"],
    ],
    [
        "SE",
        ["ABC 123", "ABC123", "ABC 100", "ABC 120", "ABC 12A", "åke"],
        ["ABC 000", "ABC 12O", "ABI 123", "ABC-123"],
    ],
    [
        "SG",
        [
            "SBA 1234 A",
            "SBA1234A",
            "SBA 1 A",
            "SG 1234 A",
            "EA 1234 C",
            "SMA 12 B",
            "E 23 H",
        ],
        ["SBA 12345 A", "SBA 1234", "SBA 1234 O", "ABCD 12 A"],
    ],
    [
        "US",
        ["ABC123", "ABC 1234", "ABC-123", "7ABC123"],
        ["A", "ABCDEFGHI", "ABC  123", "-ABC1"],
    ],
];

function pairs(column: 1 | 2): [string, string][] {
    return samples.flatMap((sample) =>
        sample[column].map((text): [string, string] => [sample[0], text]),
    );
}

describe("isLicensePlate", () => {
    it("has samples for every country it knows", () => {
        expect(samples.map(([country]) => country)).toStrictEqual(
            listLicensePlateCountries(),
        );
    });

    it.each(pairs(1))("accepts a %s plate %s", (country, text) => {
        expect(isLicensePlate({ text, country })).toBe(true);
    });

    it.each(pairs(2))("refuses %s text %s", (country, text) => {
        expect(isLicensePlate({ text, country })).toBe(false);
    });

    it("reads the country without case and refuses an unknown one", () => {
        expect(isLicensePlate({ text: "MH 12 AB 1234", country: "in" })).toBe(
            true,
        );
        expect(isLicensePlate({ text: "MH 12 AB 1234", country: "ZZ" })).toBe(
            false,
        );
    });

    it.each(listLicensePlateCountries())(
        "finishes a long hostile %s input quickly",
        (country) => {
            const start = performance.now();
            for (const unit of ["A", "1", "A ", "1-"]) {
                const text = `${unit.repeat(100_000)}!`;
                expect(isLicensePlate({ text, country })).toBe(false);
            }
            expect(performance.now() - start).toBeLessThan(3000);
        },
    );
});
