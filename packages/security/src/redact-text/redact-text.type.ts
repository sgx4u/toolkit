import type {
    NationalIdCountryType,
    RedactionDetectorType,
    RedactionFindingType,
    RedactionKindType,
    RedactionVaultType,
} from "../types/redaction.type.js";

export type RedactTextArgumentsType = {
    /** The text to scan. */
    text: string;
    /**
     * The built-in kinds to find. An empty list finds none of them.
     *
     * @defaultValue every built-in kind except `"namedSecret"`
     */
    kinds?: readonly RedactionKindType[];
    /**
     * Finders of more kinds of value.
     *
     * @defaultValue `[]`
     */
    detectors?: readonly RedactionDetectorType[];
    /**
     * ISO 3166-1 alpha-2 codes of the countries whose phone numbers are also
     * found without `+`, such as `["IN", "US"]`. A code that is not one, such
     * as `"UK"` for `"GB"`, finds nothing.
     *
     * @defaultValue `[]`, so only numbers written with `+` are found
     */
    phoneCountries?: readonly string[];
    /**
     * The countries whose national identity numbers the kind `"nationalId"`
     * finds, such as `["BR", "GB"]`: a CPF for `"BR"`, a SIN for `"CA"`, a
     * DNI or NIE for `"ES"`, a National Insurance number for `"GB"`, a
     * codice fiscale for `"IT"`. Each number is checked as `isNationalId` of
     * `@sgx4u/validate` checks it. It may hold the separators its
     * country writes it with, and no letter or digit may touch it. A number
     * with a check digit is also found written in one run, so some other
     * numbers pass: about one in ten where there is one check digit, as for
     * `"CA"` and `"NL"`. A National Insurance number has no check digit: it
     * is found written as `AB 12 34 56 C`, or in one run only right after a
     * label such as `NINO`, `NI number` or `National Insurance number`. A
     * number in one run that reads as a compact date-time is not found, as a
     * Swedish personal number with century may be.
     *
     * @defaultValue `[]`, so no national identity number is found
     */
    nationalIdCountries?: readonly NationalIdCountryType[];
    /**
     * More names whose values the kind `"namedSecret"` hides, compared without
     * case, `-`, `_` or `.`.
     *
     * @defaultValue `[]`
     */
    secretNames?: readonly string[];
    /**
     * The text written in place of each value, or a function given the kind
     * and the value. With it, nothing is added to the vault, so
     * `restoreText` cannot put the values back.
     *
     * @defaultValue a numbered placeholder such as `[EMAIL_1]`
     */
    replacement?: string | ((kind: string, value: string) => string);
    /**
     * The vault of an earlier call, so that its values keep their
     * placeholders and numbering goes on. It is copied, not changed.
     *
     * @defaultValue `{}`
     */
    vault?: RedactionVaultType;
};

/** The redacted text, the values taken out of it and where they were. */
export type RedactTextResultType = {
    /** The text with each value replaced. */
    text: string;
    /** Placeholder to original value, including the vault passed in. */
    vault: RedactionVaultType;
    /** One entry for each replaced value, left to right. */
    findings: RedactionFindingType[];
};
