import type { IsParseableBooleanInputType } from "./is-parseable-boolean.type.js";
import { normalizeParseRequest } from "../utils/normalize-parse-request.util.js";
import { readBooleanToken } from "../utils/read-boolean-token.util.js";
import { resolveRequestSettings } from "../utils/resolve-parse-settings.util.js";

/**
 * Reports whether `parseBoolean` would return a boolean for the same value, ignoring `fallback`.
 *
 * The argument is the value alone, or one flat object that owns `value`
 * and the same options as `parseBoolean`, except `fallback`. A fallback on
 * the object is validated and then ignored, so an unrecognized value still
 * returns `false`. The value under test never causes a throw. A bad option
 * still does.
 *
 * @throws {@link TypeError} When an option has the wrong type.
 * @throws {@link RangeError} When a word in `truthyWords` or `falsyWords` is already on the other side after trim and case-folding. The message names that list and the word.
 * @example
 * isParseableBoolean("maybe"); // false
 */
export function isParseableBoolean(input: IsParseableBooleanInputType): boolean;
/** @param value - A candidate token, with default parse options. */
export function isParseableBoolean(value: unknown): boolean;
export function isParseableBoolean(valueOrInput: unknown): boolean {
    const request = normalizeParseRequest(valueOrInput);
    const settings = resolveRequestSettings(request, "isParseableBoolean");
    return readBooleanToken({ value: request.value, settings }) !== undefined;
}
