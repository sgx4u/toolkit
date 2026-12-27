import { readTextArguments } from "../utils/arguments.util.js";
import { toAsciiLowerCase } from "../utils/ascii-case.util.js";
import {
    detectParcelCarrier,
    matchesParcelCarrier,
} from "../utils/parcel-tracking.util.js";
import type { IsTrackingNumberArgumentsType } from "./is-tracking-number.type.js";

/**
 * Reports whether text is a parcel tracking number.
 *
 * The call takes the text itself or one arguments object. Spaces and
 * hyphens are ignored, and letters are read without ASCII case, as
 * `getParcelCarrier` reads them. Without `carrier`, the text is accepted
 * when any carrier `getParcelCarrier` knows accepts it. With `carrier`,
 * only that carrier's formats and check digits are used, so a number
 * that fits another carrier gives `false`. An unknown `carrier` name
 * gives `false`. Empty text gives `false`. Nothing throws and no input
 * is mutated.
 *
 * @example
 * isTrackingNumber("1Z5R89390357567127") // true
 * isTrackingNumber("986578788855") // true
 * isTrackingNumber({ text: "986578788855", carrier: "ups" }) // false
 * isTrackingNumber("Hello") // false
 * @see {@link getParcelCarrier} Names the carrier of a tracking number.
 */
export function isTrackingNumber(
    input: string | IsTrackingNumberArgumentsType,
): boolean {
    const { text, carrier } =
        readTextArguments<IsTrackingNumberArgumentsType>(input);

    return carrier === undefined
        ? detectParcelCarrier(text) !== undefined
        : matchesParcelCarrier(text, toAsciiLowerCase(carrier));
}
