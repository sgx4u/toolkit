import { assertIdPrefix, isIdPrefix } from "../utils/prefix.util.js";
import type {
    ParsePrefixedIdArgumentsType,
    PrefixedIdType,
} from "./parse-prefixed-id.type.js";

/**
 * Splits an id such as `user_…` into its prefix and body.
 *
 * The id is split at its last underscore. The body must be letters and digits,
 * of any length, and the prefix letters and digits with single underscores
 * between them. With a `prefix` given, another prefix gives `undefined`; the
 * comparison sees upper and lower case as different. Other text gives
 * `undefined`. It reads the form only, not whether the id exists.
 *
 * @throws {RangeError} When `prefix` is given and is not letters and digits with
 * single underscores between them.
 * @decision A `prefix` no id can have, such as `user_`, throws, because
 * `undefined` would make every id look unknown.
 * @example
 * parsePrefixedId("order_item_42") // { prefix: "order_item", body: "42" }
 * parsePrefixedId({ text: "order_42", prefix: "user" }) // undefined
 * parsePrefixedId("order") // undefined
 * @see {@link createPrefixedId} Creates such an id.
 * @see {@link expandUuid} Gives the UUID of a body.
 */
export function parsePrefixedId(
    input: string | ParsePrefixedIdArgumentsType,
): PrefixedIdType | undefined {
    const { text, prefix: required }: ParsePrefixedIdArgumentsType =
        typeof input === "string" ? { text: input } : input;
    if (required !== undefined) {
        assertIdPrefix({ functionName: "parsePrefixedId", prefix: required });
    }

    const split = text.lastIndexOf("_");
    if (split === -1) return undefined;

    const prefix = text.slice(0, split);
    const body = text.slice(split + 1);
    if (!isIdPrefix(prefix) || !/^[0-9A-Za-z]+$/.test(body)) return undefined;
    if (required !== undefined && prefix !== required) return undefined;

    return { prefix, body };
}
