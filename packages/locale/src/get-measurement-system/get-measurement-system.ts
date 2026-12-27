import {
    fahrenheitCountries,
    letterPaperCountries,
    mileCountries,
} from "../data/measurement.data.js";
import { getCountry } from "../get-country/get-country.js";
import type { MeasurementSystemType } from "./get-measurement-system.type.js";

/**
 * Returns the distance unit, temperature unit and paper size a country uses.
 *
 * It is for the defaults of a new account; let people change them. The country
 * is any code `getCountry` reads, and an unknown one gives `undefined`. The
 * values are those of Unicode CLDR, and the territories of the United States
 * have the units of the United States.
 *
 * @example
 * getMeasurementSystem("US") // { distance: "mile", temperature: "fahrenheit", paperSize: "letter" }
 * getMeasurementSystem("GB") // { distance: "mile", temperature: "celsius", paperSize: "a4" }
 * getMeasurementSystem("IN") // { distance: "kilometer", temperature: "celsius", paperSize: "a4" }
 * getMeasurementSystem("ZZ") // undefined
 * @see {@link getCountry} The other facts of a country.
 */
export function getMeasurementSystem(
    country: string,
): MeasurementSystemType | undefined {
    const code = getCountry(country)?.alpha2;
    if (code === undefined) return undefined;

    return {
        distance: mileCountries.split(" ").includes(code)
            ? "mile"
            : "kilometer",
        temperature: fahrenheitCountries.split(" ").includes(code)
            ? "fahrenheit"
            : "celsius",
        paperSize: letterPaperCountries.split(" ").includes(code)
            ? "letter"
            : "a4",
    };
}
