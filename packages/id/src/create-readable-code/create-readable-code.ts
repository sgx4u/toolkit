import { crockfordAlphabet } from "../constants/crockford.constant.js";
import { getCheckCharacter, readCodeLength } from "../utils/code.util.js";
import { pickCharacters } from "../utils/random.util.js";
import type { CreateReadableCodeArgumentsType } from "./create-readable-code.type.js";

/**
 * Creates a code a person can read out and type, such as `7KQ4-M9XT`.
 *
 * The characters are digits and uppercase letters without `I`, `L`, `O` and
 * `U`, in groups joined by hyphens. Each random character holds 5 bits, so 8
 * of them give about a million million codes. Make the column unique and limit
 * the tries. A check character catches every single wrong character, and every
 * swap of two characters in a code of up to 31. {@link parseReadableCode} gives
 * a code without hyphens, so store that form to compare with it.
 *
 * @throws {RangeError} When `length` is not from 1 (2 with a check character)
 * to 128, or `groupSize` is not a whole number of 1 or more.
 * @throws {Error} When the runtime has no `crypto.getRandomValues`.
 * @example
 * createReadableCode({ random: (byteLength) => new Uint8Array(byteLength) }) // "0000-0000"
 * createReadableCode({
 *     length: 9,
 *     groupSize: 3,
 *     random: (byteLength) => new Uint8Array(byteLength).fill(10),
 * }) // "AAA-AAA-AAA"
 * @see {@link parseReadableCode} Reads what a person typed.
 * @see {@link createNumericCode} A code of digits only.
 */
export function createReadableCode({
    groupSize = 4,
    hasCheckCharacter = false,
    length = 8,
    random,
}: CreateReadableCodeArgumentsType = {}): string {
    const functionName = "createReadableCode";
    const size = readCodeLength({ functionName, hasCheckCharacter, length });
    if (!Number.isInteger(groupSize) || groupSize < 1) {
        throw new RangeError(
            `${functionName}: groupSize must be a whole number of 1 or more, received ${groupSize}`,
        );
    }

    let code = pickCharacters({
        alphabet: [...crockfordAlphabet],
        functionName,
        length: hasCheckCharacter ? size - 1 : size,
        random,
    });
    if (hasCheckCharacter) code += getCheckCharacter(code);

    const groups: string[] = [];
    for (let start = 0; start < size; start += groupSize) {
        groups.push(code.slice(start, start + groupSize));
    }

    return groups.join("-");
}
