import type { DampArgumentsType } from "./damp.type.js";
import { blend } from "../utils/interpolation.util.js";
import { toFinite } from "../utils/number.util.js";

/**
 * Moves a value towards a target by exponential smoothing, at any frame rate.
 *
 * Two short steps end where one step of their total time does. An infinite
 * `deltaTime` reaches the target. A negative `smoothing` or `deltaTime`, or a
 * result that is not finite, gives `undefined`.
 *
 * @example
 * damp({ current: 0, target: 10, smoothing: 0, deltaTime: 16 }) // 10
 * damp({ current: 0, target: 10, smoothing: 100, deltaTime: 0 }) // 0
 * @see {@link interpolateLinear} Blends by a given amount.
 */
export function damp({
    current,
    target,
    smoothing,
    deltaTime,
}: DampArgumentsType): number | undefined {
    if (!(smoothing >= 0 && deltaTime >= 0)) return undefined;

    const amount = smoothing === 0 ? 1 : 1 - Math.exp(-deltaTime / smoothing);

    return toFinite(blend(current, target, amount));
}
