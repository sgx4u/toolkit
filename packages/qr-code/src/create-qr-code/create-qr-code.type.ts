/**
 * How much of a damaged or covered code can still be read: about 7% for
 * `"low"`, 15% for `"medium"`, 25% for `"quartile"` and 30% for `"high"`.
 */
export type QrCodeErrorCorrectionType = "low" | "medium" | "quartile" | "high";

/** Arguments of `createQrCode`. */
export type CreateQrCodeArgumentsType = {
    /**
     * The text the code holds. A link is opened and a `upi:` or `otpauth:`
     * address is handed to an app by most scanners.
     */
    text: string;
    /**
     * A higher level survives more damage and holds less text.
     *
     * @defaultValue `"medium"`
     */
    errorCorrection?: QrCodeErrorCorrectionType;
    /**
     * The smallest version to use, a whole number from 1 to 40. A text that
     * needs more space still gets a larger version. Set it to give several
     * codes one size.
     *
     * @defaultValue `1`
     */
    minimumVersion?: number;
};

/** A QR code as a grid of dark and light modules. */
export type QrCodeType = {
    /** The size step of the code, from 1 (21 modules) to 40 (177 modules). */
    version: number;
    /** The number of modules on each side, without any margin. */
    size: number;
    /** The level the code was made with. */
    errorCorrection: QrCodeErrorCorrectionType;
    /** `modules[row][column]` is `true` for a dark module. */
    modules: boolean[][];
};
