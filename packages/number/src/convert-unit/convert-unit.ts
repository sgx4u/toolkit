import type { ConvertUnitArgumentsType } from "./convert-unit.type.js";
import type {
    RatioDefinitionType,
    TemperatureDefinitionType,
} from "../data/units.data.js";
import type { UnitType } from "../types/unit.type.js";
import { UNITS } from "../data/units.data.js";
import {
    addDecimals,
    divideDecimals,
    multiplyDecimals,
} from "../utils/decimal.util.js";

/**
 * Converts a measure from one unit to another, such as miles to kilometers or
 * Celsius to Fahrenheit.
 *
 * It converts length, area, volume, mass, temperature, speed, pressure,
 * energy, power and fuel use, with the exact factors of the standards. The
 * arithmetic is decimal, so 36.6 °C is `97.88` °F, and the result is the number
 * nearest to the exact answer, not rounded any further. A temperature with many
 * digits can be off in its last one.
 *
 * A value that is not finite, two units that measure different things, or a
 * result too large for a number gives `undefined`. So does 0 when the
 * conversion divides by it: 0 L/100 km has no value in miles per gallon.
 *
 * @example
 * convertUnit({ value: 36.6, from: "celsius", to: "fahrenheit" }) // 97.88
 * convertUnit({ value: 5, from: "mile", to: "kilometer" }) // 8.04672
 * convertUnit({ value: 8, from: "liter-per-100-kilometer", to: "kilometer-per-liter" }) // 12.5
 * @see {@link splitUnit} Writes one measure in several units, such as feet and inches.
 */
export function convertUnit<From extends UnitType>({
    value,
    from,
    to,
}: ConvertUnitArgumentsType<From>): number | undefined {
    // Names read from outside may not be units, such as "feet" or "toString".
    if (!Object.hasOwn(UNITS, from) || !Object.hasOwn(UNITS, to)) {
        return undefined;
    }

    const source = UNITS[from];
    const target = UNITS[to];
    if (source.kind !== target.kind || !Number.isFinite(value)) {
        return undefined;
    }
    if ((from as UnitType) === to) return value;

    if (source.kind === "temperature") {
        return convertTemperature(
            value,
            source,
            target as TemperatureDefinitionType,
        );
    }

    return convertRatio(value, source, target as RatioDefinitionType);
}

/** Moves to the freezing point of water, rescales, and moves back. */
function convertTemperature(
    value: number,
    source: TemperatureDefinitionType,
    target: TemperatureDefinitionType,
): number | undefined {
    // One division at the end, so only one result is ever rounded.
    const scaled = multiplyDecimals(value, source.size);
    const offset = addDecimals(
        multiplyDecimals(target.freezing, target.size)!,
        -multiplyDecimals(source.freezing, source.size)!,
    )!;
    const moved =
        scaled === undefined ? undefined : addDecimals(scaled, offset);

    return moved === undefined
        ? undefined
        : divideDecimals([moved], [target.size]);
}

/** Multiplies and divides by the factors of the two units. */
function convertRatio(
    value: number,
    source: RatioDefinitionType,
    target: RatioDefinitionType,
): number | undefined {
    const top = [source.factor, source.times ?? 1, target.divisor ?? 1];
    const bottom = [target.factor, target.times ?? 1, source.divisor ?? 1];
    // A unit such as L/100 km goes down when the others go up.
    if (source.isInverse) return divideDecimals(top, [...bottom, value]);
    if (target.isInverse) return divideDecimals(bottom, [...top, value]);

    return divideDecimals([value, ...top], bottom);
}
