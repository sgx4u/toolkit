import { omit } from "../omit/omit.js";
import { pick } from "../pick/pick.js";
import type {
    SplitObjectArgumentsType,
    SplitObjectResultType,
} from "./split-object.type.js";

/**
 * Splits an object into the listed keys and the rest.
 *
 * A listed key the object does not have appears in neither part.
 *
 * @example
 * splitObject({ object: { id: 1, name: "Ann" }, keys: ["id"] });
 * // { picked: { id: 1 }, omitted: { name: "Ann" } }
 *
 * @see {@link pick}
 * @see {@link omit}
 */
export function splitObject<Source extends object, Key extends keyof Source>(
    splitObjectArguments: SplitObjectArgumentsType<Source, Key>,
): SplitObjectResultType<Source, Key> {
    return {
        picked: pick(splitObjectArguments),
        omitted: omit(splitObjectArguments),
    };
}
