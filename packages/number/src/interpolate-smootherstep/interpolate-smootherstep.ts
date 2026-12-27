import type { InterpolateSmootherstepArgumentsType } from "./interpolate-smootherstep.type.js";
import { blend } from "../utils/interpolation.util.js";
import { toFinite } from "../utils/number.util.js";

/**
 * Blends from `start` to `end` with a very soft start and stop.
 *
 * The amount is kept within 0 to 1 and eased with `6t⁵ - 15t⁴ + 10t³`, so the
 * speed also starts and ends at zero change. An amount or a result that is not
 * finite gives `undefined`.
 *
 * @example
 * interpolateSmootherstep({ start: 0, end: 100, amount: 0.5 }) // 50
 * @see {@link interpolateSmoothstep} Eases less.
 */
export function interpolateSmootherstep({
    start,
    end,
    amount,
}: InterpolateSmootherstepArgumentsType): number | undefined {
    if (!Number.isFinite(amount)) return undefined;

    const t = Math.min(1, Math.max(0, amount));
    const eased = t * t * t * (t * (t * 6 - 15) + 10);

    return toFinite(blend(start, end, eased));
}
