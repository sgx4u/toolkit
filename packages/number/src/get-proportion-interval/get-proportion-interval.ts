import type {
    GetProportionIntervalArgumentsType,
    ProportionIntervalType,
} from "./get-proportion-interval.type.js";
import { numberError } from "../utils/number.util.js";

/**
 * Returns the Wilson score interval of a proportion, such as 8 successes in 10 trials.
 *
 * The interval is the range in which the true proportion is likely to lie. It
 * is wide for few trials and narrow for many, so sorting by `lower` ranks
 * 95 of 100 above 1 of 1. It stays inside 0 through 1, also for no successes
 * or only successes. There is no continuity correction. No trials give
 * `undefined`.
 *
 * @returns The two ends of the interval, or `undefined` when `total` is `0`.
 * @throws {@link RangeError} When `total` is not a whole number of at least 0, when `successes` is not a whole number from 0 through `total`, or when `confidence` is not above 0 and below 1.
 * @example
 * getProportionInterval({ successes: 0, total: 20 }) // { lower: 0, upper: 0.16112515827076002 }
 */
export function getProportionInterval({
    successes,
    total,
    confidence = 0.95,
}: GetProportionIntervalArgumentsType): ProportionIntervalType | undefined {
    const functionName = "getProportionInterval";
    if (!Number.isInteger(total) || total < 0) {
        throw numberError(
            { functionName, name: "total", value: total },
            "a whole number of at least 0",
        );
    }
    if (!Number.isInteger(successes) || successes < 0 || successes > total) {
        throw numberError(
            { functionName, name: "successes", value: successes },
            `a whole number from 0 through total ${total}`,
        );
    }
    if (!(confidence > 0 && confidence < 1)) {
        throw numberError(
            { functionName, name: "confidence", value: confidence },
            "a number above 0 and below 1",
        );
    }
    if (total === 0) return undefined;

    const z = -getNormalQuantile((1 - confidence) / 2);
    const proportion = successes / total;
    const denominator = 1 + (z * z) / total;
    const center = (proportion + (z * z) / (2 * total)) / denominator;
    const halfWidth =
        (z / denominator) *
        Math.sqrt(
            (proportion * (1 - proportion)) / total +
                (z * z) / (4 * total * total),
        );

    // The ends are exact in theory; rounding would leave them a hair off.
    return {
        lower: successes === 0 ? 0 : center - halfWidth,
        upper: successes === total ? 1 : center + halfWidth,
    };
}

/**
 * Returns the point below which a standard normal value falls with the given
 * probability, for a probability above 0 and at most 0.5.
 *
 * It is Peter Acklam's rational approximation, with a relative error below
 * `1.2e-9`.
 *
 * @example
 * getNormalQuantile(0.025) // -1.959963986120195
 */
function getNormalQuantile(probability: number): number {
    if (probability < 0.02425) {
        const q = Math.sqrt(-2 * Math.log(probability));

        return (
            (((((-7.784894002430293e-3 * q - 3.223964580411365e-1) * q -
                2.400758277161838) *
                q -
                2.549732539343734) *
                q +
                4.374664141464968) *
                q +
                2.938163982698783) /
            ((((7.784695709041462e-3 * q + 3.224671290700398e-1) * q +
                2.445134137142996) *
                q +
                3.754408661907416) *
                q +
                1)
        );
    }

    const q = probability - 0.5;
    const r = q * q;

    return (
        ((((((-3.969683028665376e1 * r + 2.209460984245205e2) * r -
            2.759285104469687e2) *
            r +
            1.38357751867269e2) *
            r -
            3.066479806614716e1) *
            r +
            2.506628277459239) *
            q) /
        (((((-5.447609879822406e1 * r + 1.615858368580409e2) * r -
            1.556989798598866e2) *
            r +
            6.680131188771972e1) *
            r -
            1.328068155288572e1) *
            r +
            1)
    );
}
