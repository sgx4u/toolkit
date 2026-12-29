import { readTextArguments } from "../utils/arguments.util.js";
import type { HashStringArgumentsType } from "./hash-string.type.js";

/**
 * Returns a fast non-cryptographic hash of the UTF-16 code units of `text`.
 *
 * The algorithm is cyrb53, a public-domain 53-bit hash by bryc. The result
 * is a non-negative safe integer, the same on every run and platform. The
 * call takes the bare text or one arguments object. Use it for cache keys,
 * picking a colour from a name, and stable A/B groups. Never use it for
 * passwords, signatures or anything an attacker must not predict. Nothing
 * throws and no input is mutated.
 *
 * @example
 * hashString("a") // 7929297801672961
 * hashString("revenge") // 4051478007546757
 * hashString({ text: "revenue", seed: 1 }) // 8697026808958300
 */
export function hashString(input: string | HashStringArgumentsType): number {
    const { text, seed = 0 } =
        readTextArguments<HashStringArgumentsType>(input);
    let hash1 = 0xdeadbeef ^ seed;
    let hash2 = 0x41c6ce57 ^ seed;
    for (let index = 0; index < text.length; index += 1) {
        const code = text.charCodeAt(index);
        hash1 = Math.imul(hash1 ^ code, 2654435761);
        hash2 = Math.imul(hash2 ^ code, 1597334677);
    }

    hash1 = Math.imul(hash1 ^ (hash1 >>> 16), 2246822507);
    hash1 ^= Math.imul(hash2 ^ (hash2 >>> 13), 3266489909);
    hash2 = Math.imul(hash2 ^ (hash2 >>> 16), 2246822507);
    hash2 ^= Math.imul(hash1 ^ (hash1 >>> 13), 3266489909);

    return 4294967296 * (2097151 & hash2) + (hash1 >>> 0);
}
