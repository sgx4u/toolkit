import { toError } from "../to-error/to-error.js";
import { toJsonData } from "../utils/json.util.js";
import type {
    SerializedErrorType,
    SerializeErrorOptionsType,
} from "./serialize-error.type.js";

/**
 * Writes an error as JSON-safe data, for a log, a queue or an answer, with its
 * causes and aggregated errors.
 *
 * A value that is not an error is turned into one first, as `toError` does. The
 * data holds `name`, `message`, `code`, `cause`, `errors`, the `error` and
 * `suppressed` of a `SuppressedError`, and the own properties of each error.
 * The `toJSON` of an error is ignored, and that of another object is called
 * once.
 *
 * A property whose key looks like a secret is left out at every level, in any
 * case, with `-` or `_`, and in brackets, as in `user[token]` or `token[0]`:
 * - a key with `password`, `passwd`, `passphrase`, `passcode`, `secret`,
 *   `authorization`, `cookie`, `credential`, `privateKey` or `connectionString`
 *   in it;
 * - a key that ends in `token`, `accessTokens`, `apiTokens`, `authTokens`,
 *   `refreshTokens`, `sessionTokens`, `bearer`, `jwt`, `apiKey`, `apiKeys`,
 *   `sessionId`, `pwd`, `pswd`, `userpass`, `dbpass`, `pgpass`, `smtppass`,
 *   `basicAuth`, `proxyAuth`, `redisAuth`, `authHeader`, `pfx`, `cvv`, `cvc`,
 *   `otp`, `otpCode`, `clientKeyData`, `codeVerifier`, `clientAssertion`,
 *   `samlAssertion`, `samlResponse`, `deviceCode`, or `backupCode` or
 *   `recoveryCode` with or without an `s`;
 * - a key that ends in `accessKey`, `accountKey`, `appKey`, `authKey`,
 *   `clientKey`, `encryptionKey`, `functionsKey`, `hmacKey`, `jwtKey`,
 *   `masterKey`, `serviceRoleKey`, `sessionKey`, `signingKey` or
 *   `subscriptionKey`, or in the plural of one, such as `signingKeys`;
 * - the key `auth` or `idTokens`, a key whose last word is `pass` or `pw`, such
 *   as `dbPass`, and the key `key` of an object that also has a `cert`, as TLS
 *   options do.
 *
 * A number at the end of a key does not count, so `apiKey2` and `DB_PASS_2` are
 * left out too. Only `auth` must stand alone: `auth0` is kept.
 *
 * The raw headers of a Node request, response or socket, in `_header`,
 * `rawHeaders`, `outputData` and `_pendingData`, and the agent of a request,
 * which holds TLS keys and other requests, are left out too. Messages and other
 * texts are not scanned.
 *
 * A cycle becomes `"[Circular]"`, and what is below `maximumDepth` becomes
 * `"[Truncated]"`. After 100,000 values, an object or a list ends with one
 * `"[Truncated]"` and the rest is left out. Functions are left out, a `bigint`
 * becomes text and a `Date` ISO text. A `Set` or a typed array becomes a list,
 * and a `Map` an object, or a list of entries when a key is not text. `Headers`
 * and `URLSearchParams` become an object, with a list for a parameter that is
 * given more than once. The error is not changed.
 *
 * @throws {RangeError} When `maximumDepth` is not a whole number from 0 to 500.
 *
 * @decision The keys `pin`, `session` and `signature` are kept, because their
 * values can help to find a fault.
 * @decision `DBPASS`, `PGPASS` and `SMTPPASS` are left out by name, because in
 * one case their last word cannot be told from that of `BYPASS`.
 * @decision `URLSearchParams` are written, because `{}` reads as a request
 * without parameters.
 * @decision A `FormData` is written as `{}`, because its fields rarely help to
 * find a fault.
 * @decision With `includeStack`, a value that is not an error is written with
 * the stack of this call, because that shows where the value was caught.
 *
 * @example
 * serializeError(new TypeError("Bad id", { cause: new Error("empty") }))
 * // { name: "TypeError", message: "Bad id",
 * //   cause: { name: "Error", message: "empty" } }
 *
 * @example
 * serializeError(Object.assign(new Error("Refused"), { apiKey: "k", status: 401 }))
 * // { name: "Error", message: "Refused", status: 401 }
 *
 * @see {@link deserializeError}
 * @see {@link formatError}
 */
export function serializeError(
    error: unknown,
    { includeStack = false, maximumDepth = 10 }: SerializeErrorOptionsType = {},
): SerializedErrorType {
    if (
        !Number.isInteger(maximumDepth) ||
        maximumDepth < 0 ||
        maximumDepth > 500
    ) {
        throw new RangeError(
            `serializeError: maximumDepth must be a whole number from 0 to 500, received ${maximumDepth}`,
        );
    }

    return toJsonData(toError(error), {
        includeStack,
        maximumDepth,
    }) as SerializedErrorType;
}
