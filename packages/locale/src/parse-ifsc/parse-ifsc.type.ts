/** The parts of an IFSC. */
export type ParsedIfscType = {
    /** The IFSC in upper case. */
    ifsc: string;
    /** The first four letters, which name the bank. */
    bankCode: string;
    /** The last six characters, after the `0`, which name the branch. */
    branchCode: string;
};
