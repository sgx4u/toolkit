/** The kind of holder the fourth character of a PAN names. */
export type PanHolderType =
    | "association of persons"
    | "body of individuals"
    | "company"
    | "firm"
    | "government"
    | "Hindu undivided family"
    | "artificial juridical person"
    | "local authority"
    | "individual"
    | "trust";

/** The parts of a PAN. */
export type ParsedPanType = {
    /** The PAN in upper case. */
    pan: string;
    /** The kind of holder, from the fourth character. */
    holderType: PanHolderType;
};
