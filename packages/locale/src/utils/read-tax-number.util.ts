import { isTaxId } from "@sgx4u/validate";

/**
 * Reads an Indian PAN or GSTIN of `length` characters that `isTaxId` accepts,
 * in upper case and without the spaces and hyphens it was written with.
 */
export function readTaxNumber(
    text: string,
    length: 10 | 15,
): string | undefined {
    if (!isTaxId({ text, country: "IN" })) return undefined;

    const number = text.replaceAll(/[^0-9a-z]/gi, "").toUpperCase();

    return number.length === length ? number : undefined;
}
