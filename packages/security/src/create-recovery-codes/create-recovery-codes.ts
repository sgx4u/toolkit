import { encodeBase32 } from "@sgx4u/string";
import { assertWholeNumber } from "../utils/argument.util.js";

/**
 * Creates single-use recovery codes, for a person who has lost the device
 * that makes their one-time codes.
 *
 * Each code is two groups of 5 lowercase letters and digits from `2` to `7`,
 * 50 random bits. Show the codes once, store only a keyed hash of each (made
 * with `signHmac` and a server secret), and delete a hash when its code is
 * used.
 *
 * @throws {RangeError} When `count` is not a whole number from 1 to 100.
 *
 * @example
 * createRecoveryCodes().length // 10
 * createRecoveryCodes(2)[0].length // 11
 * @see {@link signHmac} Makes the hash to store.
 * @see {@link verifyTotpCode} Checks the ordinary one-time code.
 */
export function createRecoveryCodes(count: number = 10): string[] {
    assertWholeNumber({
        functionName: "createRecoveryCodes",
        name: "count",
        value: count,
        minimum: 1,
        maximum: 100,
    });

    return Array.from({ length: count }, () => {
        // 7 random bytes make 12 Base32 characters, each of 5 even bits.
        const text = encodeBase32(crypto.getRandomValues(new Uint8Array(7)))
            .slice(0, 10)
            .toLowerCase();

        return `${text.slice(0, 5)}-${text.slice(5)}`;
    });
}
