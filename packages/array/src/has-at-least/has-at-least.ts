import type { HasAtLeastArgumentsType } from "./has-at-least.type.js";
import { readArgumentRecord } from "../utils/argument-record.util.js";

/**
 * Reports whether an array has at least `count` items.
 *
 * `array.length >= count` decides the result. The array is not mutated.
 * A non-array `array`, a `count` that is not a finite number, and a
 * non-object argument all return `false`. Bad input does not throw;
 * an error from a getter or proxy on the value propagates.
 */
export function hasAtLeast(
    hasAtLeastArguments: HasAtLeastArgumentsType,
): boolean;
/**
 * @returns `false` when `hasAtLeastArguments` is not an object.
 */
export function hasAtLeast(
    hasAtLeastArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): false;
export function hasAtLeast(hasAtLeastArguments: object): boolean;
export function hasAtLeast(hasAtLeastArguments: unknown): boolean {
    const parsed =
        readArgumentRecord<HasAtLeastArgumentsType>(hasAtLeastArguments);
    if (parsed === undefined) return false;
    if (!Array.isArray(parsed.array)) return false;
    if (typeof parsed.count !== "number" || !Number.isFinite(parsed.count)) {
        return false;
    }

    return parsed.array.length >= parsed.count;
}
