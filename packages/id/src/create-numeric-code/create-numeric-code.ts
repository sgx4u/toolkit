import { ID_ALPHABETS } from "../constants/id-alphabets.constant.js";
import { readInteger } from "../utils/integer.util.js";
import { pickCharacters } from "../utils/random.util.js";
import type { CreateNumericCodeArgumentsType } from "./create-numeric-code.type.js";

/**
 * Creates a random code of digits, such as the one sent by text message.
 *
 * Every code of the length is equally likely, leading zeros included, so keep
 * it as text. A six-digit code is one in a million: limit the tries and let it
 * expire.
 *
 * @throws {RangeError} When `length` is not from 1 to 10000.
 * @throws {Error} When the runtime has no `crypto.getRandomValues`.
 * @example
 * createNumericCode({
 *     random: (byteLength) => new Uint8Array(byteLength).fill(7),
 * }) // "777777"
 * @see {@link createReadableCode} A code with letters.
 */
export function createNumericCode({
    length = 6,
    random,
}: CreateNumericCodeArgumentsType = {}): string {
    const functionName = "createNumericCode";

    return pickCharacters({
        alphabet: [...ID_ALPHABETS.digits],
        functionName,
        length: readInteger({
            functionName,
            name: "length",
            value: length,
            minimum: 1,
            maximum: 10_000,
        }),
        random,
    });
}
