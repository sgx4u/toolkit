import { createQrCode } from "../create-qr-code/create-qr-code.js";
import { assertErrorCorrection } from "../utils/error-correction.util.js";
import { assertMargin } from "../utils/svg.util.js";
import type { FormatQrCodeTextArgumentsType } from "./format-qr-code-text.type.js";

/**
 * Makes a QR code for a text, as lines of block characters for a terminal.
 *
 * Use it in a command line tool to hand a link, a pairing code or an
 * `otpauth:` address to a phone. One character holds two modules, one above
 * the other, so the code looks square in a font of the usual shape. A
 * terminal with light text on a dark background is expected; set `isInverted`
 * for dark text on a light one.
 *
 * @returns The lines joined with `\n`, or `undefined` when the text does not
 * fit in a QR code.
 * @throws {RangeError} When `margin` is not a whole number from 0 to 100, or
 * `errorCorrection` is not one of the four levels of `createQrCode`.
 * @example
 * console.log(formatQrCodeText("https://example.com"));
 * formatQrCodeText("https://example.com")?.split("\n").length; // 17
 * @see {@link formatQrCodeSvg} Draws the code for a page.
 * @see {@link createQrCode}
 * @see {@link formatWifiQrText} Writes the text of a Wi-Fi network.
 */
export function formatQrCodeText(
    input: string | FormatQrCodeTextArgumentsType,
): string | undefined {
    const {
        text,
        errorCorrection = "medium",
        margin = 4,
        isInverted = false,
    }: FormatQrCodeTextArgumentsType = typeof input === "string"
        ? { text: input }
        : input;

    assertMargin("formatQrCodeText", margin);
    assertErrorCorrection("formatQrCodeText", errorCorrection);

    const code = createQrCode({ text, errorCorrection });
    if (code === undefined) return undefined;

    const { modules, size } = code;
    // The text color draws the light modules, or the dark ones when inverted.
    const isDrawn = (row: number, column: number): boolean =>
        (modules[row]?.[column] ?? false) === isInverted;
    const lines: string[] = [];
    for (let row = -margin; row < size + margin; row += 2) {
        // The last line may have only an upper half; the rest is not the code.
        const hasLower = row + 1 < size + margin;
        let line = "";
        for (let column = -margin; column < size + margin; column += 1) {
            const isUpper = isDrawn(row, column);
            const isLower = hasLower && isDrawn(row + 1, column);
            line += isUpper ? (isLower ? "█" : "▀") : isLower ? "▄" : " ";
        }

        lines.push(line);
    }

    return lines.join("\n");
}
