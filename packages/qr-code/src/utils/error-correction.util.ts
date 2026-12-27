import type { QrCodeErrorCorrectionType } from "../create-qr-code/create-qr-code.type.js";

const levelNames = ["low", "medium", "quartile", "high"];

/**
 * Throws a `RangeError`, in the name of the calling function, for a level that
 * is none of the four. A form or a request can send any text.
 */
export function assertErrorCorrection(
    functionName: string,
    errorCorrection: QrCodeErrorCorrectionType,
): void {
    if (!levelNames.includes(errorCorrection)) {
        throw new RangeError(
            `${functionName}: errorCorrection must be "low", "medium", "quartile" or "high", received ${JSON.stringify(errorCorrection)}`,
        );
    }
}
