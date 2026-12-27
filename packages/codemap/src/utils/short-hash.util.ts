import { createHash } from "node:crypto";

/** How many hex characters of the SHA-256 digest a hash keeps. */
const SHORT_HASH_LENGTH = 12;

/**
 * Hashes text to the first 12 hex characters of its SHA-256 digest, the form
 * every codemap hash takes.
 */
export function shortHash(text: string): string {
    return createHash("sha256")
        .update(text, "utf8")
        .digest("hex")
        .slice(0, SHORT_HASH_LENGTH);
}
