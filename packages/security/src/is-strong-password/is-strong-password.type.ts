/**
 * This is a policy check. It is not a measure of how hard a password is
 * to guess.
 */
export type IsStrongPasswordArgumentsType = {
    /** The text this function reads. */
    text: string;
    /**
     * Minimum number of Unicode code points. `NaN` and a negative number
     * become `0`, and a fraction is cut to a whole number.
     *
     * @defaultValue 8
     */
    minimumLength?: number;
    /**
     * When `true`, a lowercase letter is required.
     *
     * @defaultValue true
     */
    requireLowercase?: boolean;
    /**
     * When `true`, an uppercase letter is required.
     *
     * @defaultValue true
     */
    requireUppercase?: boolean;
    /**
     * When `true`, a decimal number is required.
     *
     * @defaultValue true
     */
    requireNumber?: boolean;
    /**
     * When `true`, a visible character that is not a letter, number or mark
     * is required.
     *
     * @defaultValue true
     */
    requireSymbol?: boolean;
};
