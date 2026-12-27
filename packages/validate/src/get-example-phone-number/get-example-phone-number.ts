import { phoneExampleByCountry } from "../data/phone-number-example.data.js";
import { phonePlanByCountry } from "../data/phone-number.data.js";
import { toAsciiUpperCase } from "../utils/ascii-case.util.js";

/**
 * Gives an example of a mobile number of a country, for the placeholder of a
 * form field or for test data.
 *
 * The country is an ISO 3166-1 alpha-2 code, and its case is ignored. The
 * number is in E.164 form; `formatPhoneNumber` writes it as people do. It is
 * valid and follows the examples of libphonenumber, but it may belong to
 * someone, so never call it or send it a message. Tristan da Cunha, `TA`, has
 * no mobile numbers and gives a fixed line. Nothing throws.
 *
 * @returns `undefined` for a country that is not known.
 * @example
 * getExamplePhoneNumber("GB") // "+447400123456"
 * formatPhoneNumber({ text: getExamplePhoneNumber("GB")!, format: "national" }) // "07400 123456"
 * getExamplePhoneNumber("ZZ") // undefined
 * @see {@link formatPhoneNumber} Writes a number in another form.
 * @see {@link listPhoneNumberCountries} Lists the countries.
 */
export function getExamplePhoneNumber(country: string): string | undefined {
    const region = toAsciiUpperCase(country);
    if (!Object.hasOwn(phoneExampleByCountry, region)) return undefined;

    return `+${phonePlanByCountry[region]!.cc}${phoneExampleByCountry[region]}`;
}
