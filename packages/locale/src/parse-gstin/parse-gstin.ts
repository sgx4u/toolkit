import { gstinStateNameByCode } from "../data/gstin-state-names.data.js";
import { readTaxNumber } from "../utils/read-tax-number.util.js";
import type { ParsedGstinType } from "./parse-gstin.type.js";

/**
 * Reads an Indian GST identification number and verifies its check digit.
 *
 * It reads what `isTaxId` of `@sgx4u/validate` accepts: letter case, spaces
 * and hyphens do not matter. Only the 15 character number of a regular
 * taxpayer, with `Z` in place 14, is read. Text of another shape, an unknown
 * state code, a PAN that `parsePan` rejects and a wrong check digit give
 * `undefined`. A result does not show that the number is registered. Nothing
 * throws.
 *
 * @example
 * parseGstin("27ABCPD1234F1ZC")
 * // { gstin: "27ABCPD1234F1ZC", stateCode: "27", stateName: "Maharashtra", pan: "ABCPD1234F", entityNumber: "1", checkCharacter: "C" }
 * parseGstin("27ABCPD1234F1ZD") // undefined
 * @see {@link parsePan} Reads the PAN inside it.
 */
export function parseGstin(text: string): ParsedGstinType | undefined {
    const gstin = readTaxNumber(text, 15);
    if (gstin === undefined) return undefined;

    const stateCode = gstin.slice(0, 2);
    const stateName = gstinStateNameByCode[stateCode];
    if (stateName === undefined) return undefined;

    return {
        gstin,
        stateCode,
        stateName,
        pan: gstin.slice(2, 12),
        entityNumber: gstin.charAt(12),
        checkCharacter: gstin.charAt(14),
    };
}
