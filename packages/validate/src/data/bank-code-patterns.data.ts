/**
 * The shape of a national bank code by ISO 3166-1 alpha-2 country, as
 * `isBankCode` reads it. The check digits of `CN`, `PL` and `US` are not part
 * of the pattern.
 *
 * Formats:
 * - AT, BE, CZ, DE, DK, FR, GR, HK, IE, IT, JP, KR, NL, NO, NZ, RU, SE,
 *   SG, SK, TH, TW, ZA: Goldman Sachs Transaction Banking
 *   "Global Routing Codes" (as of 2025-03-31) and the MUFG clearing-code
 *   table (2025-11-17).
 * - AU BSB, CA CPA, GB sort code, IN IFSC, US ABA: the same tables, with
 *   the hyphenated forms named by Pay.UK, APCA and Payments Canada.
 * - CH IID: 3 to 5 digits, SIX.
 * - FI: 1 to 4 digits, the length set by the prefix, Finance Finland
 *   "Finnish Monetary Institution Codes and BICs".
 * - PT: 4-digit bank code, Banco de Portugal.
 * - PL: 8-digit settlement number with a weighted mod 10 check digit,
 *   Narodowy Bank Polski.
 * - CN CNAPS: 12 digits with a mod 11,10 check digit, People's Bank of China.
 * - ES: 4-digit entidad, Banco de España.
 * - BR COMPE: 3 digits, Banco Central do Brasil.
 * - MX: 3-digit bank code at the start of a CLABE, Banco de México.
 *
 * These are published identifier shapes, not a registry of issued codes.
 */
export const bankCodePatternByCountry: Readonly<Record<string, RegExp>> = {
    AT: /^\d{5}$/,
    AU: /^(?:\d{6}|\d{3}-\d{3})$/,
    BE: /^\d{3}$/,
    BR: /^\d{3}$/,
    CA: /^(?:\d{5}-\d{3}|0\d{8})$/,
    CH: /^\d{3,5}$/,
    CN: /^\d{12}$/,
    CZ: /^\d{4}$/,
    DE: /^\d{8}$/,
    DK: /^\d{4}$/,
    ES: /^\d{4}$/,
    FI: /^(?:[0-25689]|3\d|4\d{2}|7[19]\d|7[2-8]\d{2})$/,
    FR: /^(?:\d{5}|\d{10})$/,
    GB: /^(?:\d{6}|\d{2}-\d{2}-\d{2})$/,
    GR: /^\d{7}$/,
    HK: /^\d{3}$/,
    IE: /^(?:\d{6}|\d{2}-\d{2}-\d{2})$/,
    IN: /^[A-Z]{4}0[\dA-Z]{6}$/i,
    IT: /^(?:\d{5}|\d{10})$/,
    JP: /^(?:\d{4}|\d{7})$/,
    KR: /^\d{3}$/,
    MX: /^\d{3}$/,
    NL: /^[A-Z]{4}$/i,
    NO: /^\d{4}$/,
    NZ: /^\d{6}$/,
    PL: /^\d{8}$/,
    PT: /^\d{4}$/,
    RU: /^\d{9}$/,
    SE: /^(?:\d{4}|8\d{4})$/,
    SG: /^(?:\d{4}|\d{7})$/,
    SK: /^\d{4}$/,
    TH: /^\d{3}$/,
    TW: /^(?:\d{3}|\d{7})$/,
    US: /^\d{9}$/,
    ZA: /^\d{6}$/,
};
