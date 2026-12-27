import type { RoundingModeType } from "../types/rounding-mode.type.js";

/** `numerator / denominator` as a whole number, for a `denominator` above 0. */
export function divideRounded(
    numerator: bigint,
    denominator: bigint,
    mode: RoundingModeType,
): bigint {
    const towardsZero = numerator / denominator;
    const remainder = numerator % denominator;
    if (remainder === 0n || mode === "trunc") return towardsZero;

    const sign = remainder < 0n ? -1n : 1n;
    const away = towardsZero + sign;
    if (mode === "ceil") return sign > 0n ? away : towardsZero;
    if (mode === "floor") return sign < 0n ? away : towardsZero;

    const doubled = remainder * sign * 2n;
    if (doubled !== denominator) {
        return doubled > denominator ? away : towardsZero;
    }
    if (mode === "halfEven")
        return towardsZero % 2n === 0n ? towardsZero : away;

    return away;
}
