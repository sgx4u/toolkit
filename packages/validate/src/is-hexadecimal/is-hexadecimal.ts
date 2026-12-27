import { hex } from "zod/mini";
import type { ZodMiniCustomStringFormat } from "zod/mini";

let schema: ZodMiniCustomStringFormat<"hex"> | undefined;

/**
 * Reports whether text is hexadecimal digits, by the rules of Zod's `hex`.
 *
 * The answer is the one `z.hex()` gives, so it agrees with a Zod schema in
 * the same application. Digits are in either letter case and a `0x` prefix
 * is rejected. Empty text gives `true`, because it holds no character
 * outside the alphabet. Nothing throws and no input is mutated.
 *
 * @example
 * isHexadecimal("deadBEEF") // true
 * isHexadecimal("") // true
 * isHexadecimal("0x1") // false
 * @see {@link isHexColor} Checks a hexadecimal color, with an optional `#`.
 * @see {@link isHash} Checks a digest of a given algorithm.
 * @see {@link isMongoObjectId} Checks a 24-digit hexadecimal identifier.
 * @see {@link isBase32} Checks RFC 4648 Base32 text.
 * @see {@link isEthereumAddress} Checks the shape of an Ethereum address.
 */
export function isHexadecimal(text: string): boolean {
    schema ??= hex();

    return schema.safeParse(text).success;
}
