import { createQrCode } from "../create-qr-code/create-qr-code.js";
import { assertErrorCorrection } from "../utils/error-correction.util.js";
import { assertMargin, toRowPath, writeCodeSvg } from "../utils/svg.util.js";
import type { FormatQrCodeSvgArgumentsType } from "./format-qr-code-svg.type.js";

/**
 * Makes a QR code for a text, as the text of an SVG picture.
 *
 * The code is the one `createQrCode` makes. All dark modules are one path, so
 * no thin lines show between them. The picture has no width or height and
 * fills the space you give it, so set its size in CSS or on the element that
 * holds it. The colors and the title are escaped, so a value from a user
 * cannot add markup, and characters that XML cannot hold are left out.
 *
 * @returns `undefined` when the text does not fit in a QR code.
 * @throws {RangeError} When `margin` is not a whole number from 0 to 100, or
 * `errorCorrection` is not one of the four levels of `createQrCode`.
 * @example
 * formatQrCodeSvg("https://example.com")?.startsWith("<svg "); // true
 * @example
 * formatQrCodeSvg({
 *     text: "otpauth://totp/Example:ada?secret=JBSWY3DPEHPK3PXP",
 *     title: "Scan with your authenticator app",
 * })?.includes("<title>Scan with your authenticator app</title>"); // true
 * @see {@link createQrCode}
 * @see {@link formatBarcodeSvg} Draws a barcode.
 * @see {@link formatWifiQrText} Writes the text of a Wi-Fi network.
 */
export function formatQrCodeSvg(
    input: string | FormatQrCodeSvgArgumentsType,
): string | undefined {
    const {
        text,
        errorCorrection = "medium",
        margin = 4,
        color = "#000000",
        backgroundColor = "#ffffff",
        title,
    }: FormatQrCodeSvgArgumentsType = typeof input === "string"
        ? { text: input }
        : input;

    assertMargin("formatQrCodeSvg", margin);
    assertErrorCorrection("formatQrCodeSvg", errorCorrection);

    const code = createQrCode({ text, errorCorrection });
    if (code === undefined) return undefined;

    const side = code.size + margin * 2;

    return writeCodeSvg({
        width: side,
        height: side,
        path: code.modules
            .map((modules, row) =>
                toRowPath({
                    modules,
                    left: margin,
                    top: row + margin,
                    height: 1,
                }),
            )
            .join(""),
        color,
        backgroundColor,
        title,
    });
}
