export type IsFqdnArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * When `true`, the name needs a dot and a top-level label of at least two
     * letters, or a `xn--` punycode label.
     *
     * @defaultValue true
     */
    requireTopLevelDomain?: boolean;
    /**
     * When `true`, `_` may appear inside a label.
     *
     * @defaultValue false
     */
    allowUnderscore?: boolean;
    /**
     * When `true`, a single leading `*.` wildcard label is accepted.
     *
     * @defaultValue false
     */
    allowWildcard?: boolean;
    /**
     * When `true`, a label may contain letters and marks outside ASCII, such
     * as `münchen.de`. Punycode labels such as `xn--mnchen-3ya.de` are
     * accepted either way.
     *
     * @defaultValue false
     */
    allowInternationalDomain?: boolean;
};
