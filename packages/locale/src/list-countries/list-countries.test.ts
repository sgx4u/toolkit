import { describe, expect, it } from "vitest";
import { listCountries } from "./list-countries.js";

describe("listCountries", () => {
    it("sorts every country by English name", () => {
        const names = listCountries().map((country) => country.name);
        expect(names).toHaveLength(250);
        expect(names).toEqual([...names].sort(new Intl.Collator("en").compare));
    });

    it("keeps one continent", () => {
        const europe = listCountries({ continent: "EU" });
        expect(europe.every((country) => country.continent === "EU")).toBe(
            true,
        );
        expect(europe.map((country) => country.alpha2)).toContain("FR");
    });

    it("sorts by the names of a locale", () => {
        expect(listCountries({ locale: "de" })[0]?.alpha2).toBe("AF");
        expect(listCountries({ locale: "de" })[1]?.alpha2).toBe("EG");
    });

    it("returns a new array", () => {
        listCountries().pop();
        expect(listCountries()).toHaveLength(250);
    });

    it("rejects a malformed locale", () => {
        expect(() => listCountries({ locale: "!" })).toThrow(
            'listCountries: locale must be a BCP 47 language tag, received "!"',
        );
    });
});
