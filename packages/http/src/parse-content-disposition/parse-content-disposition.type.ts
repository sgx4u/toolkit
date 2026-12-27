/** The parts of a `Content-Disposition` value. */
export type ContentDispositionEntryType = {
    /** The disposition, lowercased, such as `attachment` or `form-data`. */
    type: string;
    /** The file name, from `filename*` when it can be read, else `filename`. */
    filename?: string;
    /** The field name of a `form-data` part. */
    name?: string;
    /** Every parameter as written, names lowercased and values unquoted. */
    parameters: Record<string, string>;
};
