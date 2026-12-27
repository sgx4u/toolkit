export type IsHexColorArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * When `true`, `#RGB` and `#RGBA` are accepted.
     *
     * @defaultValue true
     */
    allowShort?: boolean;
    /**
     * When `true`, `#RGBA` and `#RRGGBBAA` are accepted.
     *
     * @defaultValue true
     */
    allowAlpha?: boolean;
};
