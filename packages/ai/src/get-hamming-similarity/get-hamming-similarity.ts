import { assertSameLength } from "../utils/vector.util.js";
import type { GetHammingSimilarityArgumentsType } from "./get-hamming-similarity.type.js";

/**
 * Returns the share of bits that two binary vectors have in common.
 *
 * `1` means every bit is equal, `0` that none is, and unrelated vectors come
 * out near `0.5`. It reads bytes as {@link toBinaryVector} writes them, and
 * also signed bytes in an `Int8Array`. Two empty vectors give `0`. The inputs
 * are not mutated.
 *
 * @returns A number from 0 through 1.
 * @throws {@link RangeError} When the vectors have different lengths, or `dimensions` does not end in their last byte.
 * @example
 * getHammingSimilarity({ first: [0b11110000], second: [0b11000000] }) // 0.75
 * @see {@link toBinaryVector} Makes the bytes.
 */
export function getHammingSimilarity({
    first,
    second,
    dimensions = first.length * 8,
}: GetHammingSimilarityArgumentsType): number {
    assertSameLength("getHammingSimilarity", first.length, second.length);
    const isInLastByte =
        Number.isInteger(dimensions) &&
        dimensions <= first.length * 8 &&
        (dimensions > (first.length - 1) * 8 || first.length === 0);
    if (!isInLastByte || dimensions < 0) {
        throw new RangeError(
            `getHammingSimilarity: dimensions must be a number of bits that ends in the last of ${first.length} bytes, received ${dimensions}`,
        );
    }
    if (dimensions === 0) return 0;

    let different = 0;
    for (let index = 0; index < first.length; index += 1) {
        let bits = (first[index]! ^ second[index]!) & 0xff;
        const unused = (index + 1) * 8 - dimensions;
        if (unused > 0) bits &= 0xff << unused;
        for (; bits !== 0; bits &= bits - 1) different += 1;
    }

    return (dimensions - different) / dimensions;
}
