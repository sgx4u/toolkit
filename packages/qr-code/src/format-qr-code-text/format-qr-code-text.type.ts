import type { QrCodeErrorCorrectionType } from "../create-qr-code/create-qr-code.type.js";

/** Arguments of `formatQrCodeText`. */
export type FormatQrCodeTextArgumentsType = {
    /** The text the code holds. */
    text: string;
    /**
     * A higher level survives more damage and holds less text.
     *
     * @defaultValue `"medium"`
     */
    errorCorrection?: QrCodeErrorCorrectionType;
    /**
     * Light modules around the code, a whole number from 0 to 100. Scanners
     * expect 4.
     *
     * @defaultValue `4`
     */
    margin?: number;
    /**
     * Whether the terminal shows dark text on a light background.
     *
     * @defaultValue `false`
     */
    isInverted?: boolean;
};
