import type { RandomGaussianArgumentsType } from "./random-gaussian.type.js";
import { toFinite } from "../utils/number.util.js";

/**
 * Returns a random number from a normal distribution, the bell curve.
 *
 * It takes two samples of `random` and applies the Box-Muller transform. A mean
 * that is not finite, or a standard deviation that is negative or not finite,
 * gives `undefined`.
 *
 * @example
 * randomGaussian({ mean: 50, standardDeviation: 5, random: () => 0 }) // 50
 * randomGaussian({ standardDeviation: -1 }) // undefined
 * @see {@link randomNumber} Spreads numbers evenly instead.
 */
export function randomGaussian({
    mean = 0,
    standardDeviation = 1,
    random = Math.random,
}: RandomGaussianArgumentsType = {}): number | undefined {
    if (!(standardDeviation >= 0)) return undefined;

    // `1 - random()` is above 0, so the logarithm is finite.
    const radius = Math.sqrt(-2 * Math.log(1 - random()));

    return toFinite(
        mean + radius * Math.cos(2 * Math.PI * random()) * standardDeviation,
    );
}
