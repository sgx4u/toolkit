/**
 * The kinds of barcode.
 *
 * - `"code128"`: any ASCII text, for shipping, tickets and stock.
 * - `"code39"`: digits, capital letters, spaces and `- . $ / + %`, for older
 *   scanners.
 * - `"ean13"`: the 13 digits of a product, also an ISBN-13.
 * - `"ean8"`: the 8 digits of a small product.
 * - `"upca"`: the 12 digits of a product in North America.
 * - `"itf14"`: the 14 digits of a carton.
 */
export type BarcodeFormatType =
    "code128" | "code39" | "ean13" | "ean8" | "upca" | "itf14";

/** Arguments of `createBarcode`. */
export type CreateBarcodeArgumentsType = {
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
};

/** A barcode as one row of modules. */
export type BarcodeType = {
    /** The kind of barcode. */
    format: BarcodeFormatType;
    /**
     * What the code holds: the text, with the check digit of a number. Many
     * scanners read `$`, `/`, `+` or `%` before a letter in Code 39 as another
     * character.
     */
    text: string;
    /**
     * `true` for a dark module, without the light space a scanner needs on
     * both sides: at least 11 modules.
     */
    modules: boolean[];
};
