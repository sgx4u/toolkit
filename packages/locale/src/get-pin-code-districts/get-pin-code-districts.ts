import { gstinStateNameByCode } from "../data/gstin-state-names.data.js";
import {
    pinCodeDistrictNames,
    pinCodeDistrictRuns,
} from "../data/pin-code-districts.data.js";
import { readPinCode } from "../utils/read-pin-code.util.js";
import type { PinCodeDistrictType } from "./get-pin-code-districts.type.js";

let numberedDistricts: PinCodeDistrictType[] | undefined;

/**
 * Finds the districts of an Indian PIN code, each with its state.
 *
 * All six digits count. Most PIN codes are in one district. One that crosses a
 * district or state border gives each of them, the district with the most post
 * offices first, and districts with as many in the order of their names. State
 * names are spelled as `parseGstin` spells them.
 *
 * The districts of a PIN code are those of a dated copy of the post office
 * directory, under the names that `listDistricts` gives, so a renamed district
 * has its current name. A district made by dividing or merging others cannot
 * be found by name: such a PIN code keeps the earlier district, which for
 * `Shahdara` in Delhi is one that `listDistricts` does not have. The district
 * is that of the post offices, and is not always the city that a person writes
 * in the address.
 *
 * The directory has some wrong rows. A row whose state is not one that
 * `getPinCodeStates` gives for the first three digits is left out, so a PIN
 * code with no other row has no district here, such as `799001`, whose rows
 * name a district of Telangana for an office in Tripura.
 *
 * A PIN is six digits that do not start with `0`, written together or as
 * `"110 001"`, with spaces around it allowed. Other text, a PIN code that the
 * directory has no district for and an Army Postal Service code give an empty
 * list. Nothing throws.
 *
 * @returns A new list of new objects.
 * @example
 * getPinCodeDistricts("560001")
 * // [{ district: "Bengaluru Urban", stateName: "Karnataka" }]
 * getPinCodeDistricts("605 007")
 * // [{ district: "Puducherry", stateName: "Puducherry" }, { district: "Cuddalore", stateName: "Tamil Nadu" }]
 * getPinCodeDistricts("560999") // []
 * @see {@link listDistricts} Lists the districts of a state.
 * @see {@link getPinCodeStates} Finds the states from the first three digits.
 * @see {@link getPinCodeRegion} Reads the postal region and circle.
 */
export function getPinCodeDistricts(text: string): PinCodeDistrictType[] {
    const pinCode = readPinCode(text);
    if (pinCode === undefined) return [];

    const block = pinCodeDistrictRuns[pinCode.slice(0, 3)];
    if (block === undefined) return [];

    const [numbers, runs] = block.split(":") as [string, string];
    const letters = findRun(runs, Number(pinCode.slice(3)));
    if (letters === undefined) return [];

    const districts = listNumberedDistricts();
    const used = numbers.split(" ");

    // `A` stands for the first district of the block.
    return [...letters.toUpperCase()].map((letter) => ({
        ...districts[Number.parseInt(used[letter.charCodeAt(0) - 65]!, 36)]!,
    }));
}

/** Finds the district letters of the run that holds the last three digits. */
function findRun(runs: string, suffix: number): string | undefined {
    let next = 0;
    for (const [, skipped, letters, count] of runs.matchAll(
        /(?:\.(\d+))?([A-Z][a-z]*)(\d*)/g,
    )) {
        next += Number(skipped ?? 0);
        if (suffix < next) return undefined;

        next += Number(count || 1);
        if (suffix < next) return letters;
    }

    return undefined;
}

/** Every district with its state by its number, listed on the first call. */
function listNumberedDistricts(): PinCodeDistrictType[] {
    numberedDistricts ??= pinCodeDistrictNames.flatMap(([code, names]) =>
        names.split("|").map((district) => ({
            district,
            stateName: gstinStateNameByCode[code]!,
        })),
    );

    return numberedDistricts;
}
