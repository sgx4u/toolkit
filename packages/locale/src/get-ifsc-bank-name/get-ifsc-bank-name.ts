import { ifscBankNameByCode } from "../data/ifsc-bank-names.data.js";
import { parseIfsc } from "../parse-ifsc/parse-ifsc.js";

/**
 * Finds the name of the bank of an Indian Financial System Code.
 *
 * The name is found from the first four letters, so a bank that uses another
 * bank's IFSC codes gets that bank's name. Letter case and spaces around the
 * text do not matter. Text that is not an IFSC and a bank code that is not in
 * the table give `undefined`. The table is a dated list, so a bank that is new
 * or has changed its name may be missing or have its earlier name, and a bank
 * that merged into another is missing. A result does not show that the branch
 * exists. Nothing throws.
 *
 * @example
 * getIfscBankName("HDFC0000001") // "HDFC Bank"
 * getIfscBankName("ZZZZ0000001") // undefined
 * @see {@link parseIfsc} Reads the bank and branch codes.
 */
export function getIfscBankName(text: string): string | undefined {
    const parsed = parseIfsc(text);
    if (parsed === undefined) return undefined;

    return ifscBankNameByCode[parsed.bankCode];
}
