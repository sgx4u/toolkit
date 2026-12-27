import type { JwksType, JwkType, JwtHeaderType } from "../types/jwt.type.js";
import type { AlgorithmDetailsType } from "./algorithm.util.js";
import { isJwk, suitsJwk } from "./key.util.js";

/**
 * Finds the key of a set that a token names.
 *
 * A key counts when its type and curve suit the algorithm and it is not marked
 * for encryption or for another algorithm. A token without a `kid` gets a key
 * only when just one counts, because a guess among several would hide a
 * mistake of the issuer. Of two keys with one id the first is taken.
 *
 * @returns The key, or `undefined` when the set has none for the token.
 */
export function selectJwk(
    keys: JwksType["keys"],
    { alg, kid }: JwtHeaderType,
    details: AlgorithmDetailsType,
): JwkType | undefined {
    const usable = keys.filter(
        (jwk): jwk is JwkType =>
            isJwk(jwk) &&
            suitsJwk(jwk, details) &&
            (jwk.use === undefined || jwk.use === "sig") &&
            (jwk.alg === undefined || readName(jwk.alg) === readName(alg)),
    );
    if (kid !== undefined) return usable.find((jwk) => jwk.kid === kid);

    return usable.length === 1 ? usable[0] : undefined;
}

/** Gives `EdDSA` and `Ed25519`, two names of one algorithm, the same name. */
function readName(algorithm: string): string {
    return algorithm === "EdDSA" ? "Ed25519" : algorithm;
}
