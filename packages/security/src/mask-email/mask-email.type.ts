export type MaskEmailArgumentsType = {
    /** The address to mask. */
    text: string;
    /**
     * The mask text. The first grapheme replaces each masked grapheme.
     * An empty string is read as `"*"`.
     *
     * @defaultValue `"*"`
     */
    maskCharacter?: string;
    /**
     * Graphemes of the local part left visible at the start.
     *
     * When the local part is not longer than this length, all of it is
     * masked.
     *
     * @defaultValue 1
     */
    unmaskedLocalLength?: number;
    /**
     * When `true`, the domain is copied unchanged.
     *
     * When `false`, each domain grapheme other than `.` is masked. Dots
     * stay so the domain shape remains.
     *
     * @defaultValue true
     */
    unmaskedDomain?: boolean;
};
