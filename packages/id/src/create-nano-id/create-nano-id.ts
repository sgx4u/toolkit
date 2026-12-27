import { ID_ALPHABETS } from "../constants/id-alphabets.constant.js";
import { readInteger } from "../utils/integer.util.js";
import { pickCharacters, readAlphabet } from "../utils/random.util.js";
import type { CreateNanoIdArgumentsType } from "./create-nano-id.type.js";

/**
 * Creates a short random id that is safe in a URL.
 *
 * Every character of the alphabet is equally likely, and the bytes come from
 * the secure random source. The default, 21 characters of 64, holds 126
 * random bits, a little more than a version 4 UUID. A shorter id or a smaller
 * alphabet holds fewer bits and repeats sooner.
 *
 * @throws {RangeError} When `length` is not from 1 to 10000, or `alphabet`
 * does not have 2 to 256 different characters.
 * @throws {Error} When the runtime has no `crypto.getRandomValues`.
 * @example
 * createNanoId({ random: (byteLength) => new Uint8Array(byteLength) }) // "000000000000000000000"
 * createNanoId({
 *     length: 4,
 *     alphabet: ID_ALPHABETS.lowercase,
 *     random: (byteLength) => new Uint8Array(byteLength).fill(10),
 * }) // "aaaa"
 * @see {@link createToken} A token of a given number of random bytes.
 * @see {@link createReadableCode} A code a person types.
 */
export function createNanoId({
    alphabet = ID_ALPHABETS.urlSafe,
    length = 21,
    random,
}: CreateNanoIdArgumentsType = {}): string {
    const functionName = "createNanoId";

    return pickCharacters({
        alphabet: readAlphabet({ alphabet, functionName }),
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
