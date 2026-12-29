import type {
    SplitUnitArgumentsType,
    SplittableUnitType,
    UnitPartType,
} from "./split-unit.type.js";
import type { RatioDefinitionType } from "../data/units.data.js";
import type { SameKindUnitType, UnitType } from "../types/unit.type.js";
import { convertUnit } from "../convert-unit/convert-unit.js";
import { UNITS } from "../data/units.data.js";
import { roundNumber } from "../round-number/round-number.js";
import {
    addDecimals,
    divideDecimals,
    multiplyDecimals,
} from "../utils/decimal.util.js";

/**
 * Writes one measure in several units, such as 80 kg as 12 st 8 lb.
 *
 * The parts come back from the largest unit to the smallest, one for every
 * unit of `into`, zeros included. The measure is rounded in the smallest unit
 * first, halves away from zero, so it is never 5 ft 12 in. A negative measure
 * gives no part above 0.
 *
 * Each larger unit of `into` must be a whole number, 2 or more, of the next
 * smaller one: a foot is 12 inches, but a meter is not a whole number of feet.
 * Otherwise no parts would both add up to the measure and stay below the next
 * unit, so the answer is `undefined`. Two units of the same size give it too.
 * So does a value that is not finite or too large, no unit in `into`, a name
 * that is not a unit, a unit that measures something else than `from`,
 * temperature, fuel use, or `fractionDigits` outside its range.
 *
 * @returns Parts you can pass to `Intl.NumberFormat` one by one, when `Intl`
 * knows their units.
 * @example
 * splitUnit({ value: 182.6, from: "centimeter", into: ["foot", "inch"] }) // [{ unit: "foot", value: 6 }, { unit: "inch", value: 0 }]
 * splitUnit({ value: 80, from: "kilogram", into: ["stone", "pound"] }) // [{ unit: "stone", value: 12 }, { unit: "pound", value: 8 }]
 * @see {@link convertUnit} Converts a measure to one unit.
 */
export function splitUnit<From extends SplittableUnitType>({
    value,
    from,
    into,
    fractionDigits = 0,
}: SplitUnitArgumentsType<From>):
    UnitPartType<SameKindUnitType<From>>[] | undefined {
    const units = sortBySize([...new Set(into)]);
    const smallest = units?.at(-1);
    if (units === undefined || smallest === undefined || fractionDigits < 0) {
        return undefined;
    }

    // `from` and `into` are of one kind, which `convertUnit` checks.
    const total = convertUnit({
        value: Math.abs(value),
        from: from as UnitType,
        to: smallest,
    });
    if (total === undefined) return undefined;

    // No answer for `fractionDigits` that is a fraction or above 400.
    let rest = roundNumber({ value: total, precision: fractionDigits });
    if (rest === undefined) return undefined;

    const parts: UnitPartType<SameKindUnitType<From>>[] = [];
    for (const unit of units) {
        let amount: number = rest;
        if (unit !== smallest) {
            const size = countSmaller(unit, smallest)!;
            amount = Math.floor(divideDecimals([rest], [size])!);
            rest = addDecimals(rest, -multiplyDecimals(amount, size)!)!;
        }

        // `|| 0` keeps a zero part from being -0.
        parts.push({ unit, value: (value < 0 ? -amount : amount) || 0 });
    }

    return parts;
}

/**
 * Orders units from the largest to the smallest, or gives `undefined` when
 * a name is not a unit, their amounts do not add up, they measure different
 * things, or one is not a whole number of the next.
 */
function sortBySize<Unit extends UnitType>(units: Unit[]): Unit[] | undefined {
    if (!units.every(isSplittable)) return undefined;

    const sorted = units.sort(
        (first, second) => getSize(second) - getSize(first),
    );
    const isEven = sorted.slice(1).every((unit, index) => {
        const count = countSmaller(sorted[index]!, unit);

        return Number.isInteger(count) && count! > 1;
    });

    return isEven ? sorted : undefined;
}

/** Whether `unit` is the name of a unit whose amounts add up. */
function isSplittable(unit: UnitType): boolean {
    return (
        Object.hasOwn(UNITS, unit) &&
        !["temperature", "fuel"].includes(UNITS[unit].kind)
    );
}

/** How many base units one of a unit is. */
function getSize(unit: UnitType): number {
    const {
        factor,
        times = 1,
        divisor = 1,
    } = UNITS[unit] as RatioDefinitionType;

    return (factor * times) / divisor;
}

/** How many of `smaller` one of `larger` is, when they are of one kind. */
function countSmaller(larger: UnitType, smaller: UnitType): number | undefined {
    return convertUnit({ value: 1, from: larger, to: smaller });
}
