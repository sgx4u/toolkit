import type { ParseBooleanInputType } from "./parse-boolean.type.js";
import { normalizeParseRequest } from "../utils/normalize-parse-request.util.js";
import { readBooleanToken } from "../utils/read-boolean-token.util.js";
import { resolveRequestSettings } from "../utils/resolve-parse-settings.util.js";

/**
 * Turns a recognized token into `true` or `false`.
 *
 * Pass the value on its own, or one flat object that owns `value` plus any
 * options. There is no `(value, options)` form. Primitive `true` and
 * `false` are returned as themselves. The numbers `0` and `1` are accepted,
 * and `-0` is `false` because `-0 === 0`. Strings match the English tokens
 * (`true`, `t`, `yes`, `y`, `on`, `1`, `enable`, `enabled`, and the false
 * counterparts) after trim and case-folding. Folding uses canonical
 * composition, so a decomposed spelling matches the composed word, and an
 * English token still matches when `i` was uppercased as `İ`. A `locale`
 * adds that language's yes/no words in `"extend"` mode. Greek `οχι` is
 * accepted because uppercase drops the tonos from `όχι`. `lenient` then
 * allows English `yes` or `no` with one neighboring-key typo. The
 * replacement must share an edge or a corner with the intended key, so
 * `jes` does not match `yes`.
 *
 * `null`, `""`, `"maybe"`, `"2"`, `"1.0"`, `NaN`, objects, and arrays are
 * not tokens. They return `fallback` when one was given, otherwise
 * `undefined`. The input is not mutated.
 *
 * @throws {@link TypeError} When an option has the wrong type.
 * @throws {@link RangeError} When a word in `truthyWords` or `falsyWords` is already on the other side after trim and case-folding. The message names that list and the word.
 * @example
 * parseBoolean({ value: "maybe", fallback: false }); // false
 */
export function parseBoolean(
    input: ParseBooleanInputType & { fallback: boolean },
): boolean;
/**
 * @param input - `value` plus parse options, without `fallback`.
 * @returns `undefined` when `value` is not recognized.
 * @throws {@link TypeError} When an option has the wrong type.
 * @throws {@link RangeError} When a word in `truthyWords` or `falsyWords` is already on the other side after trim and case-folding. The message names that list and the word.
 * @example
 * parseBoolean({ value: "oui", locale: "fr" }); // true
 */
export function parseBoolean(input: ParseBooleanInputType): boolean | undefined;
/**
 * @param value - A candidate token, with default parse options.
 * @returns The recognized boolean, or `undefined` when it is not a token.
 * @example
 * parseBoolean(" YES "); // true
 */
export function parseBoolean(value: unknown): boolean | undefined;
export function parseBoolean(valueOrInput: unknown): boolean | undefined {
    const request = normalizeParseRequest(valueOrInput);
    const settings = resolveRequestSettings(request, "parseBoolean");
    const parsed = readBooleanToken({ value: request.value, settings });
    if (parsed !== undefined) return parsed;
    return settings.fallback;
}
