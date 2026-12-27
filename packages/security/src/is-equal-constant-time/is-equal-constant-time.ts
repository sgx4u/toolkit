import { isBytes, toBytes } from "../utils/bytes.util.js";
import type { IsEqualConstantTimeArgumentsType } from "./is-equal-constant-time.type.js";

/**
 * Compares two texts or byte arrays in a time that does not show where they
 * differ.
 *
 * Use it in place of `===` for an API key, a token or a signature. Two texts
 * are equal when they are the same string. A text and bytes are compared as
 * UTF-8. The time grows with the length of `value`; it can show that the
 * lengths differ, so compare two hashes when the length is secret too. A
 * `value` that is neither text nor bytes, such as a header that is missing or a
 * number from a JSON body, gives `false`.
 *
 * @throws {RangeError} When `expected` is empty, or is not text or bytes, such as an environment variable that is empty or not set.
 *
 * @decision An empty `expected` throws: a secret left empty in the configuration would match an empty header and let the request in.
 * @example
 * isEqualConstantTime({ value: "key-1", expected: "key-1" }) // true
 * isEqualConstantTime({ value: "key-1", expected: "key-2" }) // false
 * @see {@link verifyHmac} Checks a signature.
 */
export function isEqualConstantTime({
    value,
    expected,
}: IsEqualConstantTimeArgumentsType): boolean {
    if (typeof expected !== "string" && !isBytes(expected)) {
        throw new RangeError(
            `isEqualConstantTime: expected must be text or bytes, received ${expected === null ? "null" : typeof expected}`,
        );
    }
    if (
        (typeof expected === "string"
            ? expected.length
            : expected.byteLength) === 0
    ) {
        throw new RangeError("isEqualConstantTime: expected must not be empty");
    }
    if (typeof value !== "string" && !isBytes(value)) return false;

    const isText = typeof value === "string" && typeof expected === "string";
    const left = isText
        ? toCodeUnits(value)
        : toBytes(value, "isEqualConstantTime", "value");
    const right = isText
        ? toCodeUnits(expected)
        : toBytes(expected, "isEqualConstantTime", "expected");

    let difference = left.length ^ right.length;
    for (let index = 0; index < left.length; index += 1) {
        difference |= left[index]! ^ right[index % right.length]!;
    }

    return difference === 0;
}

/**
 * Gives the UTF-16 code units of a text. UTF-8 would write every lone
 * surrogate as the same bytes and call unlike texts equal.
 */
function toCodeUnits(text: string): Uint16Array {
    const units = new Uint16Array(text.length);
    for (let index = 0; index < text.length; index += 1) {
        units[index] = text.charCodeAt(index);
    }

    return units;
}
