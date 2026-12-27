import { cinStateNameByCode } from "../data/cin-state-names.data.js";
import type { CinCompanyType, ParsedCinType } from "./parse-cin.type.js";

// Each code was seen in a CIN of the Ministry of Corporate Affairs' company
// master data on data.gov.in, checked 2026-12-23. The class, category and sub
// category of those records agree with the meanings in `CinCompanyType`.
const companyTypes: ReadonlySet<string> = new Set<CinCompanyType>([
    "PLC",
    "PTC",
    "OPC",
    "NPL",
    "PLN",
    "FTC",
    "FLC",
    "GOI",
    "SGC",
    "GAP",
    "GAT",
    "ULL",
    "ULT",
]);

/**
 * Reads an Indian Corporate Identification Number of a company.
 *
 * Letter case and spaces around the text do not matter. A CIN is `L` or `U`,
 * five digits, two state letters, a year from 1800 to 2099, three letters for
 * the kind of company and six digits. Other text and an unknown kind of company
 * give `undefined`. State letters that are not known are still read, so a
 * result does not show that the letters are in use. A CIN has no check digit,
 * and a result does not show that the company is registered. Nothing throws.
 *
 * @example
 * parseCin("L17110MH1973PLC019786")
 * // { cin: "L17110MH1973PLC019786", isListed: true, industryCode: "17110", stateCode: "MH", stateName: "Maharashtra", incorporationYear: 1973, companyType: "PLC", registrationNumber: "019786" }
 * parseCin("L17110MH1973XYZ019786") // undefined
 * @see {@link parsePan} Reads the PAN of a company.
 */
export function parseCin(text: string): ParsedCinType | undefined {
    const trimmed = text.trim();
    if (!/^[lu]\d{5}[a-z]{2}(?:18|19|20)\d{2}[a-z]{3}\d{6}$/i.test(trimmed)) {
        return undefined;
    }

    const cin = trimmed.toUpperCase();
    const stateCode = cin.slice(6, 8);
    const stateName = cinStateNameByCode[stateCode];
    const companyType = cin.slice(12, 15);
    if (!isCompanyType(companyType)) return undefined;

    return {
        cin,
        isListed: cin.startsWith("L"),
        industryCode: cin.slice(1, 6),
        stateCode,
        stateName,
        incorporationYear: Number(cin.slice(8, 12)),
        companyType,
        registrationNumber: cin.slice(15),
    };
}

/** Reports whether three letters name a kind of company. */
function isCompanyType(text: string): text is CinCompanyType {
    return companyTypes.has(text);
}
