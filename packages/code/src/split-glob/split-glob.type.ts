/** A glob in two parts. */
export type SplitGlobType = {
    /** The folder every match is in, as plain text, or `""`. */
    base: string;
    /** The pattern below that folder, or `undefined` when nothing is left. */
    glob: string | undefined;
};
