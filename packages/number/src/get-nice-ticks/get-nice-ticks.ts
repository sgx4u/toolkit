import type { GetNiceTicksArgumentsType } from "./get-nice-ticks.type.js";
import { readDecimal, toNumber } from "../utils/decimal.util.js";
import { divideRounded } from "../utils/rounding.util.js";

/** A step of `factor * 10 ** exponent`. */
type StepType = { factor: bigint; exponent: number };

/**
 * Returns round, evenly spaced values that cover a range, for an axis.
 *
 * The step is 1, 2 or 5 times a power of ten. The first tick is at or below
 * `start` and the last at or above `end`, and each is an exact decimal, such as
 * `0.3`. Equal bounds give one tick. A bound that is not finite, an `end` below
 * `start`, a `count` that is not a whole number from 1 to 1000, or a range or a
 * tick too large for a number gives `undefined`.
 *
 * @example
 * getNiceTicks({ start: 3, end: 97 }) // [0, 20, 40, 60, 80, 100]
 * getNiceTicks({ start: 0, end: 0.3, count: 3 }) // [0, 0.1, 0.2, 0.3]
 * @see {@link roundToIncrement} Rounds a value to a step.
 */
export function getNiceTicks({
    start,
    end,
    count = 5,
}: GetNiceTicksArgumentsType): number[] | undefined {
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) {
        return undefined;
    }
    if (!Number.isInteger(count) || count < 1 || count > 1000) return undefined;
    if (start === end) return [start];

    const step = chooseStep((end - start) / count);
    if (step === undefined) return undefined;

    const first = countSteps(start, step, "floor");
    const last = countSteps(end, step, "ceil");
    const ticks: number[] = [];
    for (let index = first; index <= last; index += 1n) {
        const tick = toNumber({
            digits: index * step.factor,
            scale: -step.exponent,
        });
        if (tick === undefined) return undefined;
        // Two steps closer than numbers can tell apart give the same tick.
        if (tick !== ticks.at(-1)) ticks.push(tick);
    }

    return ticks;
}

/** The round step nearest to `size` by ratio. */
function chooseStep(size: number): StepType | undefined {
    const exponent = Math.floor(Math.log10(size));
    const ratio = size / 10 ** exponent;
    if (!Number.isFinite(ratio)) return undefined;

    if (ratio >= Math.sqrt(50)) return { factor: 1n, exponent: exponent + 1 };
    if (ratio >= Math.sqrt(10)) return { factor: 5n, exponent };

    return { factor: ratio >= Math.SQRT2 ? 2n : 1n, exponent };
}

/** How many steps from zero reach `value`, rounded down or up. */
function countSteps(
    value: number,
    { factor, exponent }: StepType,
    mode: "floor" | "ceil",
): bigint {
    // The caller has checked that `value` is finite.
    const { digits, scale } = readDecimal(value)!;
    const shift = -scale - exponent;

    return shift >= 0
        ? divideRounded(digits * 10n ** BigInt(shift), factor, mode)
        : divideRounded(digits, factor * 10n ** BigInt(-shift), mode);
}
