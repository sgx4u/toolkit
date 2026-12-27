/** What a JWT says, unverified. */
export type DecodedJwtType = {
    /** The header, such as the algorithm in `alg` and the key id in `kid`. */
    header: Record<string, unknown>;
    /** The claims, such as `sub` and `exp`. */
    payload: Record<string, unknown>;
};
