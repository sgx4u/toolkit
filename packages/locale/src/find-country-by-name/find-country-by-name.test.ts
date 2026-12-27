import { describe, expect, it } from "vitest";
import { COUNTRIES } from "../data/countries.data.js";
import { countryAliases } from "../data/country-aliases.data.js";
import { toNameKeys } from "../utils/name-key.util.js";
import { findCountryByName } from "./find-country-by-name.js";

describe("findCountryByName", () => {
    it.each([
        ["India", "IN"],
        ["USA", "US"],
        ["u.s.a.", "US"],
        ["United States of America", "US"],
        ["UK", "GB"],
        ["U.K.", "GB"],
        ["U.A.E.", "AE"],
        ["Great Britain", "GB"],
        ["South Korea", "KR"],
        ["North Korea", "KP"],
        ["Turkey", "TR"],
        ["Türkiye", "TR"],
        ["Czech Republic", "CZ"],
        ["Ivory Coast", "CI"],
        ["Russian Federation", "RU"],
        ["Viet Nam", "VN"],
        ["Burma", "MM"],
        ["Holland", "NL"],
        ["Hong Kong", "HK"],
        ["the netherlands", "NL"],
        ["Saint Lucia", "LC"],
        ["Trinidad and Tobago", "TT"],
        ["DR Congo", "CD"],
        ["Kosovo", "XK"],
        ["Bonaire, Sint Eustatius and Saba", "BQ"],
        ["Congo", "CG"],
        ["Falkland Islands (Malvinas)", "FK"],
        ["Micronesia, Federated States of", "FM"],
        ["Saint Martin (French part)", "MF"],
        ["Korea, Democratic People's Republic of", "KP"],
        ["Palestine, State of", "PS"],
        ["Netherlands, Kingdom of the", "NL"],
        ["Congo, Democratic Republic of the", "CD"],
        ["Sint Maarten (Dutch part)", "SX"],
        ["Taiwan, Province of China", "TW"],
        ["Holy See (Vatican City State)", "VA"],
        ["Virgin Islands, British", "VG"],
        ["Virgin Islands, U.S.", "VI"],
        ["Gambia (the)", "GM"],
        ["Bahamas, The", "BS"],
        ["United States of America (the)", "US"],
        ["Korea (the Republic of)", "KR"],
        ["Korea (the Democratic People's Republic of)", "KP"],
        ["Moldova (the Republic of)", "MD"],
        ["Congo (the)", "CG"],
        ["Congo (the Democratic Republic of the)", "CD"],
        ["Falkland Islands (the) [Malvinas]", "FK"],
        ["Tanzania, the United Republic of", "TZ"],
        ["Macau", "MO"],
        ["Democratic Republic of Congo", "CD"],
        ["Republic of Congo", "CG"],
        ["Lao PDR", "LA"],
        ["Slovak Republic", "SK"],
        ["State of Palestine", "PS"],
        ["U. S. A.", "US"],
        ["Cote dIvoire", "CI"],
        ["Cote d Ivoire", "CI"],
    ])("reads %s as %s", (name, code) => {
        expect(findCountryByName(name)?.alpha2).toBe(code);
    });

    it("finds every name with an apostrophe however it is typed", () => {
        const named = COUNTRIES.flatMap((country) =>
            [
                country.name,
                ...(countryAliases[country.alpha2]?.split("|") ?? []),
            ]
                .filter((name) => /['’ʻ]/.test(name))
                .map((name) => ({ name, code: country.alpha2 })),
        );

        expect(named.length).toBeGreaterThan(0);
        for (const { name, code } of named) {
            for (const mark of ["'", "’", "", " "]) {
                const typed = name.replace(/['’ʻ]/g, mark);
                expect([typed, findCountryByName(typed)?.alpha2]).toEqual([
                    typed,
                    code,
                ]);
            }
        }
    });

    it("returns undefined for a name it does not know", () => {
        for (const name of ["", "  ", "Korea Kingdom", "Unit", "IN"]) {
            expect(findCountryByName(name)).toBeUndefined();
        }
    });

    it("gives each name to one country only", () => {
        const owners = new Map<string, string>();
        for (const country of COUNTRIES) {
            const aliases = countryAliases[country.alpha2]?.split("|") ?? [];
            for (const name of [country.name, ...aliases]) {
                for (const key of toNameKeys(name)) {
                    expect([name, owners.get(key) ?? country.alpha2]).toEqual([
                        name,
                        country.alpha2,
                    ]);
                    owners.set(key, country.alpha2);
                }
            }
        }
    });
});
