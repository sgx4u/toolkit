import { describe, expect, it } from "vitest";
import { toNameKeys } from "./name-key.util.js";

describe("toNameKeys", () => {
    it("drops case, accents and punctuation", () => {
        expect(toNameKeys("  CÔTE-divoire ")).toEqual(["cote divoire"]);
        expect(toNameKeys("St. Kitts & Nevis")).toEqual([
            "saint kitts and nevis",
        ]);
        expect(toNameKeys(" .-")).toEqual([""]);
    });

    it("drops the word the wherever it stands", () => {
        for (const name of ["The Gambia", "Gambia (the)", "Gambia, The"]) {
            expect(toNameKeys(name)).toEqual(["gambia"]);
        }
        expect(toNameKeys("Moldova (the Republic of)")).toEqual([
            "moldova republic of",
        ]);
        expect(toNameKeys("Netherlands Theland")).toEqual([
            "netherlands theland",
        ]);
    });

    it.each(["'", "’", "‘", "ʼ", "ʻ"])(
        "reads the apostrophe %s as nothing and as a space",
        (mark) => {
            expect(toNameKeys(`Cote d${mark}Ivoire`)).toEqual([
                "cote divoire",
                "cote d ivoire",
            ]);
        },
    );

    it("reads letters NFKD leaves whole as plain ones", () => {
        expect(toNameKeys("Adıyaman Łódź Đồng Trøndelag")).toEqual([
            "adiyaman lodz dong trondelag",
        ]);
        expect(toNameKeys("Æ ð þ ħ œ ß")).toEqual(["ae d th h oe ss"]);
    });

    it("joins dotted initials", () => {
        expect(toNameKeys("U.K.")).toEqual(["uk"]);
        expect(toNameKeys("U. S. A.")).toEqual(["usa"]);
        expect(toNameKeys("U.A.E")).toEqual(["uae"]);
        expect(toNameKeys("Washington D.C.")).toEqual(["washington dc"]);
        expect(toNameKeys("St.Lucia")).toEqual(["saint lucia"]);
    });
});
