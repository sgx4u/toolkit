/** Where a PIN code belongs. */
export type PinCodeRegionType = {
    /** The postal region of the first digit, such as `"Northern"`. */
    region: string;
    /**
     * The postal circle of the first two digits, as India Post writes it, or
     * `undefined` for two digits that are in no circle.
     */
    circle: string | undefined;
};
