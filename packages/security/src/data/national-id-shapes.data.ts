import type { NationalIdCountryType } from "../types/redaction.type.js";

/** How one country writes its national identity numbers in text. */
export type NationalIdShapesType = {
    /** A number that is looked for wherever it stands. */
    standalone: RegExp;
    /** A number that counts only right after one of its labels. */
    labelled?: { shape: RegExp; label: RegExp };
};

/**
 * The written forms of each country's numbers, with the separators the country
 * writes them with. Each expression has a longest match, so it is linear.
 * `isNationalId` confirms what an expression finds.
 */
export const nationalIdShapesByCountry: Readonly<
    Record<NationalIdCountryType, NationalIdShapesType>
> = {
    BE: { standalone: /\d{2}\.?\d{2}\.?\d{2}[ -]?\d{3}[ .-]?\d{2}/ },
    BG: { standalone: /\d{10}/ },
    BR: { standalone: /\d{3}([ .]?)\d{3}\1\d{3}[ -]?\d{2}/ },
    CA: { standalone: /\d{3}([ -]?)\d{3}\1\d{3}/ },
    CH: { standalone: /756([ .]?)\d{4}\1\d{4}\1\d{2}/ },
    CL: { standalone: /\d{1,2}(\.?)\d{3}\1\d{3}-?[\dKk]/ },
    CN: { standalone: /\d{17}[\dXx]/ },
    EE: { standalone: /\d{11}/ },
    ES: { standalone: /(?:\d{8}|[KLMXYZklmxyz][ -]?\d{7})[ -]?[A-Za-z]/ },
    FI: { standalone: /\d{6}[+A-FU-Y-]\d{3}[\dA-Z]/ },
    FR: {
        standalone: /\d( ?)\d{2}\1\d{2}\1(?:\d{2}|2[AB])\1\d{3}\1\d{3}\1\d{2}/,
    },
    GB: {
        standalone: /[A-Za-z]{2}([ -])\d{2}\1\d{2}\1\d{2}\1[A-Da-d]/,
        labelled: {
            shape: /[A-Za-z]{2}\d{6}[A-Da-d]?/,
            label: /(?<![a-z])(?:national[ _-]?insurance(?:[ _-]?(?:number|num|no\.?|#))?|ni[ _-]?(?:number|num|no\.?|#)|nino)["'`]? ?(?:is|[:=#-])? ?["'`(]?$/i,
        },
    },
    IT: {
        standalone:
            /[A-Za-z]{6}[\dL-Vl-v]{2}[A-Za-z][\dL-Vl-v]{2}[A-Za-z][\dL-Vl-v]{3}[A-Za-z]/,
    },
    LT: { standalone: /\d{11}/ },
    MX: { standalone: /[A-Za-z]{4}\d{6}[A-Za-z]{6}[\dA-Za-z]\d/ },
    NL: { standalone: /\d{4}([ .]?)\d{2}\1\d{3}/ },
    NO: { standalone: /\d{6}[ -]?\d{5}/ },
    PL: { standalone: /\d{11}/ },
    RO: { standalone: /\d{13}/ },
    SE: { standalone: /(?:\d{2})?\d{6}[+-]?\d{4}/ },
    TR: { standalone: /\d{11}/ },
    ZA: { standalone: /\d{6} ?\d{4} ?\d{3}/ },
};
