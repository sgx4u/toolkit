/** Reads the six digits of a PIN code, written together or as `"110 001"`. */
export function readPinCode(text: string): string | undefined {
    const pinCode = text.trim();
    if (!/^[1-9]\d{2} ?\d{3}$/.test(pinCode)) return undefined;

    return pinCode.replace(" ", "");
}
