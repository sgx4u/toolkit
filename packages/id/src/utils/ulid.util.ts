import { crockfordAlphabet } from "../constants/crockford.constant.js";

/** The largest time a ULID holds, in milliseconds: 2^48 - 1. */
export const maximumUlidTime: number = 281_474_976_710_655;

/**
 * Writes a time and 80 random bits as a 26-character ULID.
 *
 * @example
 * formatUlid({ time: 0, randomness: 1n }) // "00000000000000000000000001"
 */
export function formatUlid({
    randomness,
    time,
}: {
    randomness: bigint;
    time: number;
}): string {
    let rest = (BigInt(time) << 80n) | randomness;
    let text = "";
    for (let index = 0; index < 26; index += 1) {
        text = crockfordAlphabet.charAt(Number(rest & 31n)) + text;
        rest >>= 5n;
    }

    return text;
}
