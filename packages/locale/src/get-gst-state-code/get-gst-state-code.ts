import { gstinStateNameByCode } from "../data/gstin-state-names.data.js";
import { removeAccents } from "../utils/remove-accents.util.js";

let codeByLetters: Map<string, string> | undefined;
let codeByName: Map<string, string> | undefined;

/**
 * Finds the two-digit GST state code of an Indian state or union territory.
 *
 * Use it to turn the state of an address into the place of supply that
 * `calculateGst` takes. It reads the English name, also with `&`, without
 * spaces, with `Islands` at its end, or with `State`, `NCT of` or
 * `National Capital Territory of` as separate words, earlier names such as
 * `Orissa`, and the short forms `J&K`, `A&N`, `D&D`, `DNH` and `DNHDD`. It
 * reads the two letters too, those of ISO 3166-2 with or without `IN-`, those
 * on vehicle number plates and the ones before them, such as `UA`, also dotted
 * as in `U.P.` or `M. P.` for Uttar Pradesh and Madhya Pradesh. The case does
 * not matter. A GST code itself is returned as it is, apart from `25`, which
 * gives `26`: the two are one territory. Only the letters A to Z of a name are
 * compared, without their accents, so digits, signs and letters of other
 * scripts in it are ignored: `"Goa 403001"` gives `"30"`. Nothing throws.
 *
 * @returns The code, or `undefined` for a name that is not a state.
 * @example
 * getGstStateCode("Tamil Nadu") // "33"
 * getGstStateCode("IN-KA") // "29"
 * getGstStateCode("J&K") // "01"
 * getGstStateCode("U.P.") // "09"
 * getGstStateCode("Andaman & Nicobar Islands") // "35"
 * getGstStateCode("Bengaluru") // undefined
 * @see {@link calculateGst} Splits an amount into its taxable value and tax.
 * @see {@link listGstStates} Lists every state with its code.
 * @see {@link parseGstin} Reads the state code of a GSTIN.
 */
export function getGstStateCode(state: string): string | undefined {
    const text = removeAccents(state).trim();
    if (/^\d{1,2}$/.test(text)) {
        const code = text.padStart(2, "0");
        if (code === "25") return "26";

        return Object.hasOwn(gstinStateNameByCode, code) ? code : undefined;
    }

    // With or without dots: "UP", "U.P." and "U. P.".
    const letters = /^(?:IN-)?([A-Z])(?:\.\s*)?([A-Z])\.?$/.exec(
        text.toUpperCase(),
    );

    if (letters !== null) {
        codeByLetters ??= mapCodesByLetters();
        return codeByLetters.get(`${letters[1]}${letters[2]}`);
    }

    codeByName ??= mapCodesByName();

    // Written together, "Islands" is not a word that `simplifyName` can drop.
    return codeByName.get(simplifyName(text).replace(/islands?$/, ""));
}

/**
 * The letters of each code: ISO 3166-2:IN, vehicle numbers, older ones.
 *
 * Checked 2026-12-23 against the code lists and change histories on
 * https://en.wikipedia.org/wiki/ISO_3166-2:IN and
 * https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_India.
 */
function mapCodesByLetters(): Map<string, string> {
    return new Map(
        Object.entries({
            "01": "JK",
            "02": "HP",
            "03": "PB",
            "04": "CH",
            "05": "UK UA UT",
            "06": "HR",
            "07": "DL",
            "08": "RJ",
            "09": "UP",
            "10": "BR",
            "11": "SK",
            "12": "AR",
            "13": "NL",
            "14": "MN",
            "15": "MZ",
            "16": "TR",
            "17": "ML",
            "18": "AS",
            "19": "WB",
            "20": "JH",
            "21": "OD OR",
            "22": "CG CT",
            "23": "MP",
            "24": "GJ",
            "26": "DH DN DD",
            "27": "MH",
            "29": "KA",
            "30": "GA",
            "31": "LD",
            "32": "KL",
            "33": "TN",
            "34": "PY",
            "35": "AN",
            "36": "TS TG",
            "37": "AP",
            "38": "LA",
        }).flatMap(([code, letters]) =>
            letters.split(" ").map((pair) => [pair, code] as const),
        ),
    );
}

/** The code of each name, and of the other names and short forms in use. */
function mapCodesByName(): Map<string, string> {
    return new Map(
        [
            ...Object.entries(gstinStateNameByCode)
                // Code 25 has the name of 26 since the two territories merged.
                .filter(([code]) => code !== "25")
                .map(([code, name]) => [name, code] as const),
            ...([
                ["Dadra and Nagar Haveli", "26"],
                ["Daman and Diu", "26"],
                ["New Delhi", "07"],
                ["Orissa", "21"],
                ["Pondicherry", "34"],
                ["Uttaranchal", "05"],
                ["J&K", "01"],
                ["A&N", "35"],
                ["D&D", "26"],
                ["DNH", "26"],
                ["DNHDD", "26"],
            ] as const),
        ].flatMap(([name, code]) => [
            [simplifyName(name), code] as const,
            // Written together, the "and" of a name is no longer a word.
            [keepLetters(name), code] as const,
        ]),
    );
}

/** A name without case, spaces, signs and the words that vary. */
function simplifyName(name: string): string {
    return keepLetters(
        name
            .toLowerCase()
            .replaceAll(
                /\b(?:and|islands?|national capital territory|n\.?c\.?t\.?(?: of)?|of|state|the|u\.?t\.?|union territory)\b/g,
                "",
            ),
    );
}

/** The letters of a name, in lower case. */
function keepLetters(name: string): string {
    return name.toLowerCase().replaceAll(/[^a-z]/g, "");
}
