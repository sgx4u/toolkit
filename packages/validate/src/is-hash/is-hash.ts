import { hash } from "zod/mini";
import type { ZodMiniCustomStringFormat } from "zod/mini";
import type {
    HashAlgorithmType,
    HashEncodingType,
    IsHashArgumentsType,
} from "./is-hash.type.js";

const algorithms: readonly HashAlgorithmType[] = [
    "md5",
    "sha1",
    "sha256",
    "sha384",
    "sha512",
];
const encodings: readonly HashEncodingType[] = ["hex", "base64", "base64url"];
const schemas = new Map<string, ZodMiniCustomStringFormat>();

/**
 * Reports whether text is a digest of `algorithm`, by the rules of Zod's
 * `hash`.
 *
 * The call takes one arguments object, because `algorithm` is required. The
 * answer is the one `z.hash(algorithm, { enc: encoding })` gives, so it
 * agrees with a Zod schema in the same application. The check is the
 * length and the alphabet only. It does not hash an input. A hexadecimal
 * digest is in either letter case, a Base64 digest carries its `=`
 * padding, and a URL-safe one carries none. Empty text and an `algorithm`
 * or `encoding` outside the types give `false`. Nothing throws and no
 * input is mutated.
 *
 * @example
 * isHash({ text: "d41d8cd98f00b204e9800998ecf8427e", algorithm: "md5" }) // true
 * isHash({
 *     text: "1B2M2Y8AsgTpgAmY7PhCfg==",
 *     algorithm: "md5",
 *     encoding: "base64",
 * }) // true
 * isHash({ text: "zz", algorithm: "md5" }) // false
 * @see {@link isHexadecimal} Checks hexadecimal digits of any length.
 * @see {@link isBase64} Checks Base64 text of any length.
 */
export function isHash(input: IsHashArgumentsType): boolean {
    const { text, algorithm, encoding = "hex" } = input;
    const schema = readSchema(algorithm, encoding);

    return schema !== undefined && schema.safeParse(text).success;
}

/**
 * The schema for one algorithm and encoding, built once, or `undefined`
 * when either is unknown.
 */
function readSchema(
    algorithm: HashAlgorithmType,
    encoding: HashEncodingType,
): ZodMiniCustomStringFormat | undefined {
    const key = `${algorithm}_${encoding}`;
    const known = schemas.get(key);
    if (known !== undefined) return known;
    if (!algorithms.includes(algorithm) || !encodings.includes(encoding)) {
        return undefined;
    }

    const schema = hash(algorithm, { enc: encoding });
    schemas.set(key, schema);

    return schema;
}
