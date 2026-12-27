import { describe, expect, it } from "vitest";
import * as localeDataTopic from "./topics/locale-data.topic.js";

/** Text a form, a file or an address bar can hand over. */
const texts = [
    "",
    " ",
    "+",
    "-",
    "US-",
    "__proto__",
    "constructor",
    "toString",
    "0",
    "000000",
    "ǅ",
    "\u{1F1FA}",
    "\uD800",
    "a".repeat(100_000),
    " st".repeat(30_000),
    "Å".repeat(50_000),
];

const {
    findSubdivisionByName,
    formatAddress,
    getCountryName,
    getCurrencyName,
    getLanguageName,
    isCountryInGroup,
    listCountries,
    listCurrencies,
    listLanguages,
    CONTINENTS,
    COUNTRIES,
    CURRENCIES,
    LANGUAGES,
    ...oneText
} = localeDataTopic;

const calls: Record<string, (text: string) => unknown> = {
    ...oneText,
    formatAddress: (text) =>
        ["US", "JP", text].map((country) =>
            formatAddress({ country, street: text, city: text, region: text }),
        ),
    getCountryName: (text) => getCountryName({ country: text, locale: "fr" }),
    getCurrencyName: (text) => getCurrencyName({ currency: text }),
    getLanguageName: (text) => getLanguageName({ language: text }),
    isCountryInGroup: (text) =>
        isCountryInGroup({ country: text, group: "sepa" }),
    findSubdivisionByName: (text) =>
        findSubdivisionByName({ country: "GB", name: text }),
};

describe("input sweep", () => {
    it("knows every export", () => {
        const lists = [listCountries, listCurrencies, listLanguages];
        const tables = [CONTINENTS, COUNTRIES, CURRENCIES, LANGUAGES];
        expect(Object.keys(calls).length + lists.length + tables.length).toBe(
            Object.keys(localeDataTopic).length,
        );
        for (const list of lists) expect(list().length).toBeGreaterThan(0);
    });

    it.each(Object.entries(calls))("%s answers for any text", (_name, call) => {
        for (const text of texts) expect(() => call(text)).not.toThrow();
    });
});
