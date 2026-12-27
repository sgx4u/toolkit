import { canonicalizeJson } from "../canonicalize-json/canonicalize-json.js";
import type { HashJsonArgumentsType } from "./hash-json.type.js";

/**
 * Hashes the canonical JSON of a value, for a cache key or a change check.
 *
 * Equal data gives the same lowercase hex digest, whatever order its keys were
 * set in. A value {@link canonicalizeJson} cannot write resolves to
 * `undefined`, and so does a runtime without `crypto.subtle`, such as a page
 * served over plain HTTP.
 *
 * @example
 * await hashJson({ value: { b: 2, a: 1 } }); // "43258cff783fe7036d8a43033f830adfc60ec037382473548ac742b888292777"
 */
export async function hashJson({
    value,
    algorithm = "SHA-256",
}: HashJsonArgumentsType): Promise<string | undefined> {
    const text = canonicalizeJson(value);
    if (text === undefined) return undefined;

    try {
        const digest = await crypto.subtle.digest(
            algorithm,
            new TextEncoder().encode(text),
        );
        return Array.from(new Uint8Array(digest), (byte) =>
            byte.toString(16).padStart(2, "0"),
        ).join("");
    } catch {
        return undefined;
    }
}
