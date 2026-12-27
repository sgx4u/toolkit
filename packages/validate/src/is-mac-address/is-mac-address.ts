import { mac } from "zod/mini";
import type { ZodMiniMAC } from "zod/mini";
import { readTextArguments } from "../utils/arguments.util.js";
import type {
    IsMacAddressArgumentsType,
    MacAddressDelimiterType,
} from "./is-mac-address.type.js";

const schemas = new Map<MacAddressDelimiterType, ZodMiniMAC>();

/**
 * Reports whether text is a 48-bit MAC address, by the rules of Zod's `mac`.
 *
 * The call takes the text itself or one arguments object. The answer is the
 * one `z.mac()` gives, so it agrees with a Zod schema in the same
 * application. The text is six pairs of hexadecimal digits with
 * `delimiter` between them, a colon by default. The letters are all upper
 * case or all lower case, never a mix. The Cisco form `aabb.ccdd.eeff`,
 * twelve digits with no delimiter, an EUI-64 address, empty text and a
 * `delimiter` outside the type give `false`. Nothing throws and no input
 * is mutated.
 *
 * @example
 * isMacAddress("aa:bb:cc:dd:ee:ff") // true
 * isMacAddress({ text: "00-1A-2B-3C-4D-5E", delimiter: "-" }) // true
 * isMacAddress("aa:BB:cc:dd:ee:ff") // false
 * isMacAddress("aabbccddeeff") // false
 * @see {@link isIp} Checks an IP address.
 * @see {@link isHexadecimal} Checks hexadecimal digits of any length.
 */
export function isMacAddress(
    input: string | IsMacAddressArgumentsType,
): boolean {
    const { text, delimiter = ":" } =
        readTextArguments<IsMacAddressArgumentsType>(input);
    const schema = readSchema(delimiter);

    return schema !== undefined && schema.safeParse(text).success;
}

/** The schema for `delimiter`, built once, or `undefined` for an unknown one. */
function readSchema(
    delimiter: MacAddressDelimiterType,
): ZodMiniMAC | undefined {
    const known = schemas.get(delimiter);
    if (known !== undefined) return known;
    if (delimiter !== ":" && delimiter !== "-" && delimiter !== ".") {
        return undefined;
    }

    const schema = mac({ delimiter });
    schemas.set(delimiter, schema);

    return schema;
}
