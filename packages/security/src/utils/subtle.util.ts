/** The part of Web Crypto the package uses. */
type SubtleCryptoType = typeof globalThis.crypto.subtle;

/** A key as Web Crypto gives it. */
export type CryptoKeyType = Awaited<ReturnType<SubtleCryptoType["importKey"]>>;

/**
 * Gives `crypto.subtle`, or a clear error where the runtime has none.
 *
 * @throws {Error} When `crypto.subtle` is missing.
 */
export function getSubtleCrypto(functionName: string): SubtleCryptoType {
    const subtle = globalThis.crypto?.subtle;
    if (subtle === undefined) {
        throw new Error(
            `${functionName}: crypto.subtle is not available; browsers give it only to secure contexts, which are HTTPS and localhost`,
        );
    }

    return subtle;
}
