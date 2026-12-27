/**
 * A signature algorithm of a JWT. `HS*` signs with a shared secret, the others
 * with a private key: `RS*` and `PS*` are RSA, `ES*` is ECDSA, and `EdDSA` and
 * `Ed25519` are two names of one algorithm.
 */
export type JwtAlgorithmType =
    | "HS256"
    | "HS384"
    | "HS512"
    | "RS256"
    | "RS384"
    | "RS512"
    | "PS256"
    | "PS384"
    | "PS512"
    | "ES256"
    | "ES384"
    | "ES512"
    | "EdDSA"
    | "Ed25519";

/** A JSON Web Key (RFC 7517), with the members of its key type. */
export type JwkType = {
    /** `"RSA"`, `"EC"`, `"OKP"` or, for a shared secret, `"oct"`. */
    kty: string;
    /** The id a token names in its header. */
    kid?: string;
    /** The one algorithm the key is for. */
    alg?: string;
    /** `"sig"` for a key that signs. */
    use?: string;
    [member: string]: unknown;
};

/**
 * A JSON Web Key as Web Crypto exports it, the `JsonWebKey` of the platform,
 * whose type does not promise `kty`. A key without it is refused.
 */
export type ExportedJwkType = {
    kty?: string;
};

/** A set of JSON Web Keys, as an issuer publishes it. */
export type JwksType = {
    keys: readonly (JwkType | ExportedJwkType)[];
};

/** A key of Web Crypto, on every runtime that has it. */
export type JwtCryptoKeyType = {
    readonly type: string;
    readonly algorithm: { readonly name: string };
    readonly extractable: boolean;
    readonly usages: readonly string[];
};

/**
 * A key: a shared secret as text or bytes, a PEM text, a JSON Web Key, or a
 * `CryptoKey` of Web Crypto.
 *
 * Text that starts with `-----BEGIN` is a PEM key; other text is a secret,
 * taken as UTF-8.
 */
export type JwtKeyType =
    string | Uint8Array | JwkType | ExportedJwkType | JwtCryptoKeyType;

/** The header of a JWT. */
export type JwtHeaderType = {
    /** The algorithm the token says it is signed with. */
    alg: string;
    /** The id of the key. */
    kid?: string;
    /** The kind of token, such as `"JWT"` or `"at+jwt"`. */
    typ?: string;
    [name: string]: unknown;
};

/** The claims of a JWT. The ones named here have a fixed meaning (RFC 7519). */
export type JwtPayloadType = {
    /** Who made the token. */
    iss?: string;
    /** Who the token is about. */
    sub?: string;
    /** Who the token is for. */
    aud?: string | readonly string[];
    /** When the token expires, in seconds since 1970. */
    exp?: number;
    /** The moment before which the token is not valid, in seconds since 1970. */
    nbf?: number;
    /** When the token was made, in seconds since 1970. */
    iat?: number;
    /** The id of the token. */
    jti?: string;
    [claim: string]: unknown;
};
