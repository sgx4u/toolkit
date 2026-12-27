import { licensePlatePatternByCountry } from "../data/license-plate-patterns.data.js";
import { toAsciiUpperCase } from "../utils/ascii-case.util.js";
import type { IsLicensePlateArgumentsType } from "./is-license-plate.type.js";

/**
 * Reports whether text matches the license-plate shape for `country`.
 *
 * `country` is required, so the call takes one arguments object. Case is
 * ignored for `A` to `Z` and for `Å`, `Ä`, `Ö` and `Ü`. Spaces and hyphens are
 * accepted only where the country pattern allows them. An unknown country,
 * empty text, surrounding whitespace and a shape that does not match give
 * `false`. A shape says that a plate has a valid form, not that it was issued.
 *
 * The check reads the car plate a country issues today, with the separators
 * usually typed. Motorcycle, official, temporary and other special plates,
 * and older forms, may not pass. `US` is a general form, because every state
 * sets its own: 2 to 8 letters, digits, single spaces and hyphens, starting
 * and ending with a letter or a digit, so a short word passes. `GB` reads the
 * current form (`AB51 DVL`) and the prefix form (`Y541 BCY`), not the older
 * or Northern Ireland forms. `IN` reads the state form, with a series of one
 * to three letters, and the BH series. `SE` reads a personal plate only when
 * it is 2 to 7 letters, so a short word passes there too. Nothing throws and
 * no input is mutated.
 *
 * @example
 * isLicensePlate({ text: "MH 12 AB 1234", country: "IN" }) // true
 * isLicensePlate({ text: "22 BH 1234 AA", country: "IN" }) // true
 * isLicensePlate({ text: "AA AB-123", country: "HU" }) // true
 * isLicensePlate({ text: "123", country: "IN" }) // false
 * @see {@link listLicensePlateCountries} Lists the countries this check knows.
 */
export function isLicensePlate({
    text,
    country,
}: IsLicensePlateArgumentsType): boolean {
    const pattern = licensePlatePatternByCountry[toAsciiUpperCase(country)];
    if (pattern === undefined) return false;

    const upperCased = toAsciiUpperCase(text).replace(/[åäöü]/g, (letter) =>
        letter.toUpperCase(),
    );

    return pattern.test(upperCased);
}
