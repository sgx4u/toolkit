import { describe, expect, it } from "vitest";
import { listCurrencies } from "./list-currencies.js";

describe("listCurrencies", () => {
    it("lists the currencies in use by name", () => {
        const names = listCurrencies().map((currency) => currency.name);
        expect(names).toEqual([...names].sort(new Intl.Collator("en").compare));
        const codes = listCurrencies().map((currency) => currency.code);
        expect(codes).toEqual(expect.arrayContaining(["USD", "EUR", "INR"]));
        expect(codes).not.toContain("XXX");
    });

    it("sorts by the names of a locale", () => {
        expect(listCurrencies({ locale: "de" })[0]?.code).not.toBeUndefined();
        expect(listCurrencies({ locale: "de" })).not.toEqual(listCurrencies());
    });

    it("rejects a malformed locale", () => {
        expect(() => listCurrencies({ locale: "!" })).toThrow(RangeError);
    });
});
