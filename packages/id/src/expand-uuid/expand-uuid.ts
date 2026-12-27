import { decodeBase62 } from "../decode-base62/decode-base62.js";
import { formatUuid } from "../utils/uuid.util.js";

/**
 * Turns the 22-character form of a UUID back into the UUID.
 *
 * The result is lowercase. Text that is not 22 Base62 characters, or holds
 * more than 128 bits, gives `undefined`.
 *
 * @example
 * expandUuid("02p5oQZoHTv0zeY5yG21K3") // "017f22e2-79b0-7cc3-98c4-dc0c0c07398f"
 * expandUuid("zzzzzzzzzzzzzzzzzzzzzz") // undefined
 * @see {@link shortenUuid} Writes the short form.
 */
export function expandUuid(text: string): string | undefined {
    const bytes = decodeBase62({ text, byteLength: 16 });

    return bytes === undefined ? undefined : formatUuid(bytes);
}
