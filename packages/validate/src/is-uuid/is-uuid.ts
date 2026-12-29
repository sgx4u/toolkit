import { uuid } from "zod/mini";
import type { ZodMiniUUID } from "zod/mini";
import { readTextArguments } from "../utils/arguments.util.js";
import type { IsUuidArgumentsType, UuidVersionType } from "./is-uuid.type.js";

const schemas = new Map<UuidVersionType, ZodMiniUUID>();

/**
 * Reports whether text is an RFC 9562 UUID, by the rules of Zod's `uuid`.
 *
 * The call takes the text itself or one arguments object. The answer is the
 * one `z.uuid()` gives, so it agrees with a Zod schema in the same
 * application. The text form is 8-4-4-4-12 hexadecimal digits with
 * hyphens, in either letter case. `"any"` accepts versions 1 through 8
 * when the variant digit is `8`, `9`, `a` or `b`, and also the nil UUID and
 * the lowercase max UUID. A version number checks that digit and rejects
 * the nil and max UUIDs. Braces, a `urn:uuid:` prefix, empty text and a
 * `version` outside the type give `false`. Nothing throws and no input is
 * mutated.
 *
 * @example
 * isUuid("550e8400-e29b-41d4-a716-446655440000") // true
 * isUuid("00000000-0000-0000-0000-000000000000") // true
 * isUuid({
 *     text: "550e8400-e29b-41d4-a716-446655440000",
 *     version: 7,
 * }) // false
 * isUuid("{550e8400-e29b-41d4-a716-446655440000}") // false
 * @see {@link isUlid} Checks a ULID.
 * @see {@link isCuid2} Checks a CUID2.
 * @see {@link isNanoId} Checks a NanoID.
 * @see {@link isMongoObjectId} Checks a MongoDB ObjectId.
 * @see {@link isKsuid} Checks a KSUID.
 * @see {@link isXid} Checks an XID.
 */
export function isUuid(input: string | IsUuidArgumentsType): boolean {
    const { text, version = "any" } =
        readTextArguments<IsUuidArgumentsType>(input);
    const schema = readSchema(version);

    return schema !== undefined && schema.safeParse(text).success;
}

/** The schema for `version`, built once, or `undefined` for an unknown version. */
function readSchema(version: UuidVersionType): ZodMiniUUID | undefined {
    const known = schemas.get(version);
    if (known !== undefined) return known;

    let schema: ZodMiniUUID;
    if (version === "any") {
        schema = uuid();
    } else if (Number.isInteger(version) && version >= 1 && version <= 8) {
        schema = uuid({ version: `v${version}` });
    } else {
        return undefined;
    }

    schemas.set(version, schema);

    return schema;
}
