import type { QrCodeErrorCorrectionType } from "../create-qr-code/create-qr-code.type.js";

/** Arguments of `formatQrCodeSvg`. */
export type FormatQrCodeSvgArgumentsType = {
    /** The text the code holds. */
    text: string;
    /**
     * A higher level survives more damage and holds less text.
     *
     * @defaultValue `"medium"`
     */
    errorCorrection?: QrCodeErrorCorrectionType;
    /**
     * Light modules around the code, a whole number from 0 to 100.
     * Scanners expect 4, so lower it only when the page around the code is
     * light.
     *
     * @defaultValue `4`
     */
    margin?: number;
    /**
     * The color of the dark modules, as any CSS color. Keep it much darker
     * than the background. A blank value is read as omitted.
     *
     * @defaultValue `"#000000"`
     */
    color?: string;
    /**
     * The color behind the code, as any CSS color; `"transparent"` draws
     * none. A blank value is read as omitted.
     *
     * @defaultValue `"#ffffff"`
     */
    backgroundColor?: string;
    /** The name screen readers give the picture. Blank text adds none. */
    title?: string;
};
