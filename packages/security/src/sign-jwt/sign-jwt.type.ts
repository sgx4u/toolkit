import type {
    JwtAlgorithmType,
    JwtKeyType,
    JwtPayloadType,
} from "../types/jwt.type.js";

/** The arguments of `signJwt`. */
export type SignJwtArgumentsType = {
    /**
     * The claims, such as `sub`, `iss` and `aud`, and your own. Anyone who has
     * the token can read them. `iat` replaces the current time; `exp` comes
     * from `expiresIn`.
     */
    payload: JwtPayloadType & { exp?: never };
    /**
     * The secret, of 32 bytes or more, for `HS*`; the private key for every
     * other algorithm, as PEM, a JSON Web Key or a `CryptoKey`.
     */
    key: JwtKeyType;
    /** The algorithm, which the receiver has to accept. */
    algorithm: JwtAlgorithmType;
    /** For how long the token is valid, counted from now, in whole seconds. */
    expiresIn: number;
    /**
     * The id of the key, for a receiver that has several.
     *
     * @defaultValue the `kid` of a JSON Web Key
     */
    keyId?: string;
    /**
     * The kind of token, such as `"at+jwt"` for an access token.
     *
     * @defaultValue "JWT"
     */
    type?: string;
    /**
     * The current time, as a `Date` or in milliseconds.
     *
     * @defaultValue the current time
     */
    now?: Date | number;
};
