/** The arguments of `applyJsonMergePatch`. */
export type ApplyJsonMergePatchArgumentsType = {
    /** The JSON data to edit. It is not changed. */
    document: unknown;
    /** An RFC 7396 merge patch. */
    patch: unknown;
};
