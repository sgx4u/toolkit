/** A state or union territory of GST. */
export type GstStateType = {
    /** The two-digit GST state code, such as `"27"`. */
    code: string;
    /** The English name, spelled as `parseGstin` spells it. */
    name: string;
};
