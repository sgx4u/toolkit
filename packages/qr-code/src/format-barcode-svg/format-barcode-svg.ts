import { createBarcode } from "../create-barcode/create-barcode.js";
import { assertBarcodeFormat } from "../utils/barcode-format.util.js";
import {
    assertMargin,
    escapeXml,
    toRowPath,
    writeCodeSvg,
} from "../utils/svg.util.js";
import type { FormatBarcodeSvgArgumentsType } from "./format-barcode-svg.type.js";

/** The size of the letters under the bars, narrower than any character. */
const fontSize = 9;

/**
 * Makes a barcode for a text or a number, as the text of an SVG picture.
 *
 * The code is the one `createBarcode` makes. The picture has no width or height
 * and fills the space you give it, so set its size in CSS. For print, make the
 * narrowest bar at least 0.25 millimetres wide. The colors, the title and the
 * text are escaped, so a value from a user cannot add markup, and characters
 * that XML cannot hold are left out of the written text.
 *
 * @returns `undefined` when the format cannot hold the text.
 * @throws {RangeError} When `margin` is not a whole number from 0 to 100,
 * `height` is not a finite number above 0, or `format` is not one of the six
 * kinds of `createBarcode`.
 * @example
 * formatBarcodeSvg("ORDER-1042")?.startsWith("<svg "); // true
 * @example
 * formatBarcodeSvg({ text: "4006381333931", format: "ean13", title: "Pen" })
 *     ?.includes("<title>Pen</title>"); // true
 * @see {@link createBarcode}
 * @see {@link formatQrCodeSvg} Draws a QR code.
 */
export function formatBarcodeSvg(
    input: string | FormatBarcodeSvgArgumentsType,
): string | undefined {
    const {
        text,
        format = "code128",
        height = 50,
        margin = 11,
        isTextShown = true,
        color = "#000000",
        backgroundColor = "#ffffff",
        title,
    }: FormatBarcodeSvgArgumentsType = typeof input === "string"
        ? { text: input }
        : input;

    assertBarcodeFormat("formatBarcodeSvg", format);
    assertMargin("formatBarcodeSvg", margin);
    if (!Number.isFinite(height) || height <= 0) {
        throw new RangeError(
            `formatBarcodeSvg: height must be a finite number above 0, received ${height}`,
        );
    }

    const code = createBarcode({ text, format });
    if (code === undefined) return undefined;

    const width = code.modules.length + margin * 2;
    const baseline = margin + height + fontSize;

    return writeCodeSvg({
        width,
        height: margin * 2 + height + (isTextShown ? fontSize + 2 : 0),
        path: toRowPath({
            modules: code.modules,
            left: margin,
            top: margin,
            height,
        }),
        color,
        backgroundColor,
        title,
        ...(isTextShown && {
            caption: (fill: string) =>
                `<text x="${width / 2}" y="${baseline}" text-anchor="middle" font-family="monospace" font-size="${fontSize}" style="white-space:pre" fill="${fill}">${escapeXml(code.text)}</text>`,
        }),
    });
}
