/**
 * The kind of a company, as its CIN writes it:
 *
 * - `"PLC"`: public limited company
 * - `"PTC"`: private limited company
 * - `"OPC"`: one person company
 * - `"NPL"`: company not for profit
 * - `"PLN"`: public Nidhi company
 * - `"FTC"`: private company that is a subsidiary of a foreign company
 * - `"FLC"`: public company that is a subsidiary of a foreign company
 * - `"GOI"`: company of the Government of India
 * - `"SGC"`: company of a state government
 * - `"GAP"`: public company limited by guarantee
 * - `"GAT"`: private company limited by guarantee
 * - `"ULL"`: public company with unlimited liability
 * - `"ULT"`: private company with unlimited liability
 */
export type CinCompanyType =
    | "PLC"
    | "PTC"
    | "OPC"
    | "NPL"
    | "PLN"
    | "FTC"
    | "FLC"
    | "GOI"
    | "SGC"
    | "GAP"
    | "GAT"
    | "ULL"
    | "ULT";

/** The parts of a CIN. */
export type ParsedCinType = {
    /** The CIN in upper case. */
    cin: string;
    /** Whether character 1 is `L`, for a listed company, and not `U`. */
    isListed: boolean;
    /** Characters 2 to 6, the code of the industry. */
    industryCode: string;
    /** Characters 7 and 8, such as `"MH"`. */
    stateCode: string;
    /**
     * The English name of the state or union territory, and `undefined` when
     * the two letters are not known.
     */
    stateName: string | undefined;
    /** Characters 9 to 12, the year the company was registered. */
    incorporationYear: number;
    /** Characters 13 to 15, the kind of company. */
    companyType: CinCompanyType;
    /** The last six digits, the number the Registrar of Companies gave. */
    registrationNumber: string;
};
