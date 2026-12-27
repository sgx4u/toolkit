import { readTaxNumber } from "../utils/read-tax-number.util.js";
import type { PanHolderType, ParsedPanType } from "./parse-pan.type.js";

const holderTypeByLetter: Readonly<Record<string, PanHolderType>> = {
    A: "association of persons",
    B: "body of individuals",
    C: "company",
    F: "firm",
    G: "government",
    H: "Hindu undivided family",
    J: "artificial juridical person",
    L: "local authority",
    P: "individual",
    T: "trust",
};

/**
 * Reads an Indian Permanent Account Number and the kind of its holder.
 *
 * It reads what `isTaxId` of `@sgx4u/validate` accepts: letter case, spaces
 * and hyphens do not matter. Text that is not five letters, four digits and a
 * letter, whose digits are `0000`, or whose fourth letter names no holder,
 * gives `undefined`. A PAN has no public check digit, so this does not show
 * that the number was issued. Nothing throws.
 *
 * @example
 * parsePan("abcpd1234f") // { pan: "ABCPD1234F", holderType: "individual" }
 * parsePan("ABCDD1234F") // undefined
 * @see {@link parseGstin} Reads a GSTIN, which holds a PAN.
 */
export function parsePan(text: string): ParsedPanType | undefined {
    const pan = readTaxNumber(text, 10);
    if (pan === undefined) return undefined;

    const holderType = holderTypeByLetter[pan.charAt(3)];

    return holderType === undefined ? undefined : { pan, holderType };
}
