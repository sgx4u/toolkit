import type { BarcodeFormatType } from "../create-barcode/create-barcode.type.js";

/** Arguments of `formatBarcodeSvg`. */
export type FormatBarcodeSvgArgumentsType = {
    /**
     * The text or the number. The number of a product or a carton may leave
     * its last digit, the check digit, out.
     */
    text: string;
    /**
     * The kind of barcode.
     *
     * @defaultValue `"code128"`
     */
    format?: BarcodeFormatType;
    /**
     * The height of the bars, in the width of the narrowest bar, above 0.
     *
     * @defaultValue `50`
     */
    height?: number;
    /**
     * Light modules around the code, a whole number from 0 to 100. Scanners
     * expect 11 on both sides, so lower it only when the page around the code
     * is light.
     *
     * @defaultValue `11`
     */
    margin?: number;
    /**
     * Whether the text is written under the bars, for a person to type.
     *
     * @defaultValue `true`
     */
    isTextShown?: boolean;
    /**
     * The color of the bars, as any CSS color. Keep it much darker than the
     * background, and not red. A blank value is read as omitted.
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
