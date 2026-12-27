// eslint-disable-next-line no-restricted-imports -- the test reads files
import { readFileSync } from "node:fs";
import {
    listPhoneNumberCountries,
    isCountryCode,
    isCurrencyCode,
    isTaxId,
    listPostalCodeCountries,
} from "@sgx4u/validate";
import { describe, expect, it } from "vitest";
import {
    COUNTRIES,
    getCountry,
    getCurrency,
    getGstStateCode,
    parseGstin,
    parsePan,
} from "./index.js";

const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const pairs = letters.flatMap((first) => letters.map((last) => first + last));
const triples = pairs.flatMap((pair) => letters.map((last) => pair + last));

describe("agreement with the validate package", () => {
    it("holds the countries isCountryCode accepts, and Kosovo", () => {
        const accepted = pairs.filter((code) => isCountryCode(code));
        expect(COUNTRIES.map((country) => country.alpha2)).toEqual(
            [...accepted, "XK"].sort(),
        );
        for (const country of COUNTRIES) {
            expect(
                isCountryCode({ text: country.alpha3, format: "alpha-3" }),
            ).toBe(country.alpha2 !== "XK");
        }
    });

    it("holds the currencies isCurrencyCode accepts, among them SVC", () => {
        const ours = triples.filter((code) => getCurrency(code) !== undefined);
        const theirs = triples.filter((code) => isCurrencyCode(code));
        expect(ours).toEqual(theirs);
        expect(ours).toContain("SVC");
    });

    it("reads every PAN holder isTaxId accepts", () => {
        const read = letters.filter((letter) => {
            const text = `ABC${letter}D1234F`;
            const isValid = isTaxId({ text, country: "IN" });
            expect([text, parsePan(text) !== undefined]).toEqual([
                text,
                isValid,
            ]);
            return isValid;
        });
        expect(read.join("")).toBe("ABCFGHJLPT");
    });

    it("reads a GSTIN of every state isTaxId accepts", () => {
        for (let state = 0; state < 100; state += 1) {
            const code = String(state).padStart(2, "0");
            // One of the 36 check characters is right for each state code.
            const texts = [..."0123456789", ...letters].map(
                (check) => `${code}ABCPD1234F1Z${check}`,
            );
            const accepted = texts.filter((text) =>
                isTaxId({ text, country: "IN" }),
            );
            expect(texts.filter((text) => parseGstin(text))).toEqual(accepted);
            expect([code, accepted.length]).toEqual([
                code,
                getGstStateCode(code) === undefined ? 0 : 1,
            ]);
        }
    });

    it("knows every postal code country", () => {
        for (const code of listPostalCodeCountries()) {
            expect(getCountry(code)?.alpha2).toBe(code);
        }
    });

    it("has a calling code where the validate package has a numbering plan", () => {
        const withPlan = new Set(listPhoneNumberCountries());
        for (const country of COUNTRIES) {
            expect([country.alpha2, country.callingCode !== undefined]).toEqual(
                [country.alpha2, withPlan.has(country.alpha2)],
            );
        }
    });

    it("has the calling codes of the validate package", () => {
        const source = readFileSync(
            new URL(
                "../../validate/src/data/phone-number.data.ts",
                import.meta.url,
            ),
            "utf8",
        );
        const table = /phoneCallingCodes[^=]*= (\{[\s\S]*?\n\});/.exec(
            source,
        )?.[1];
        expect(table).toBeDefined();
        for (const country of COUNTRIES) {
            const { alpha2, callingCode } = country;
            if (callingCode === undefined) continue;
            expect(table).toMatch(
                new RegExp(`"${callingCode}": \\[[^\\]]*"${alpha2}"`),
            );
        }
    });
});
