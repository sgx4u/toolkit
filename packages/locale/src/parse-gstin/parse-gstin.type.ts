/** The parts of a GSTIN. */
export type ParsedGstinType = {
    /** The GSTIN in upper case. */
    gstin: string;
    /** The first two digits, the state code. */
    stateCode: string;
    /** The English name of the state or union territory. */
    stateName: string;
    /** The PAN of the holder, characters 3 to 12. */
    pan: string;
    /** Character 13: `1` to `9` or `A` to `Z`. */
    entityNumber: string;
    /** Character 15, the check digit, which may be a letter. */
    checkCharacter: string;
};
