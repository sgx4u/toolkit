import type {
    JwksType,
    JwtAlgorithmType,
    JwtHeaderType,
    JwtKeyType,
    JwtPayloadType,
} from "../types/jwt.type.js";

/**
 * Finds the key of a token by its header, which is not verified yet. Give
 * `undefined` for a key that is not known.
 */
export type JwtKeyResolverType = (
    header: JwtHeaderType,
) => JwtKeyType | undefined | Promise<JwtKeyType | undefined>;

/** The arguments of `verifyJwt`. */
export type VerifyJwtArgumentsType = {
    /** The token, without `Bearer `. It may come from anyone. */
    token: string;
    /**
     * The secret for `HS*`; the public key for every other algorithm, as PEM,
     * a JSON Web Key or a `CryptoKey`; a set of JSON Web Keys; or a function
     * that finds the key, such as `createJwksKeyResolver` makes.
     */
    key: JwtKeyType | JwksType | JwtKeyResolverType;
    /**
     * The algorithms the issuer signs with. They are all of `HS*` or none of
     * them.
     */
    algorithms: readonly JwtAlgorithmType[];
    /** The accepted `iss` claim, or several. Not checked when it is left out. */
    issuer?: string | readonly string[];
    /**
     * The name of your service in the `aud` claim, or several, one of which
     * must match. When it is left out, only a token without `aud` is accepted.
     */
    audience?: string | readonly string[];
    /**
     * The kind the header must name, such as `"at+jwt"` for an access token.
     * The case and a leading `application/` do not matter. Not checked when it
     * is left out.
     */
    type?: string;
    /**
     * Accepts a token without `exp`, which is valid for ever.
     *
     * @defaultValue false
     */
    allowMissingExpiry?: boolean;
    /**
     * How many seconds the clock of the issuer may differ, for `exp` and
     * `nbf`.
     *
     * @defaultValue 0
     */
    clockTolerance?: number;
    /**
     * The moment to check at, as a `Date` or in milliseconds.
     *
     * @defaultValue the current time
     */
    now?: Date | number;
};

/** Why a token must not be trusted. */
export type JwtFailureReasonType =
    | "malformed"
    | "wrongAlgorithm"
    | "wrongType"
    | "unknownKey"
    | "badSignature"
    | "missingExpiry"
    | "expired"
    | "notYetValid"
    | "wrongIssuer"
    | "wrongAudience";

/** The result of `verifyJwt`. */
export type VerifyJwtResultType =
    | {
          /** The token is genuine, in time and for you. */
          isValid: true;
          header: JwtHeaderType;
          /**
           * The claims. The registered ones have the type they are declared
           * with; check your own before use.
           */
          payload: JwtPayloadType;
      }
    | {
          /** The token must not be trusted. */
          isValid: false;
          /**
           * What is wrong, for your logs. The first check that fails gives it:
           * the form, the algorithm, the type, the key, the signature, then
           * the claims.
           */
          reason: JwtFailureReasonType;
      };
