import type { InterpolateSmoothstepArgumentsType } from "./interpolate-smoothstep.type.js";
import { blend } from "../utils/interpolation.util.js";
import { toFinite } from "../utils/number.util.js";

/**
 * Blends from `start` to `end` with a soft start and stop.
 *
 * The amount is kept within 0 to 1 and eased with `3t² - 2t³`. An amount or a
 * result that is not finite gives `undefined`.
 *
 * @example
 * interpolateSmoothstep({ start: 0, end: 100, amount: 0.25 }) // 15.625
 * @see {@link interpolateSmootherstep} Eases more gently at the ends.
 */
export function interpolateSmoothstep({
    start,
    end,
    amount,
}: InterpolateSmoothstepArgumentsType): number | undefined {
    if (!Number.isFinite(amount)) return undefined;

    const t = Math.min(1, Math.max(0, amount));

    return toFinite(blend(start, end, t * t * (3 - 2 * t)));
}
