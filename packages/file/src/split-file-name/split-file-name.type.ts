/** A file name in two parts; joined again they give the name. */
export type FileNamePartsType = {
    /** Everything before the extension. */
    stem: string;
    /** The last extension with its dot, as written, or `""` when none. */
    extension: string;
};
