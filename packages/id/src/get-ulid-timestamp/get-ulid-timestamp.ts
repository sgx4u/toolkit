import { crockfordAlphabet } from "../constants/crockford.constant.js";

/** 26 characters, the first at most `7` because a ULID is 128 bits. */
const ulidPattern = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/i;

/**
 * Reads the creation time of a ULID.
 *
 * Either letter case is read. Text that is not a ULID gives `undefined`,
 * look-alike letters such as `O` for `0` included.
 *
 * @example
 * getUlidTimestamp("01ARYZ6S41TSV4RRFFQ69G5FAV")?.getTime() // 1469918176385
 * getUlidTimestamp("not a ulid") // undefined
 * @see {@link createUlid} Creates a ULID.
 * @see {@link getUuidTimestamp} The same for a UUID.
 */
export function getUlidTimestamp(text: string): Date | undefined {
    if (!ulidPattern.test(text)) return undefined;

    let time = 0;
    for (const character of text.slice(0, 10).toUpperCase()) {
        time = time * 32 + crockfordAlphabet.indexOf(character);
    }

    return new Date(time);
}
