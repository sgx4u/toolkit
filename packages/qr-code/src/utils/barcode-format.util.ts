import type { BarcodeFormatType } from "../create-barcode/create-barcode.type.js";

const formatNames = ["code128", "code39", "ean13", "ean8", "upca", "itf14"];

/**
 * Throws a `RangeError`, in the name of the calling function, for a format
 * that is none of the six. A form or a request can send any text.
 */
export function assertBarcodeFormat(
    functionName: string,
    format: BarcodeFormatType,
): void {
    if (!formatNames.includes(format)) {
        throw new RangeError(
            `${functionName}: format must be one of ${formatNames.join(", ")}, received ${JSON.stringify(format)}`,
        );
    }
}
