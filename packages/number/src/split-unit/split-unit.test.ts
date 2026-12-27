import { describe, expect, it } from "vitest";
import type { SplittableUnitType } from "./split-unit.type.js";
import { roundNumber } from "../round-number/round-number.js";
import { convertUnit } from "../convert-unit/convert-unit.js";
import { splitUnit } from "./split-unit.js";
import { UNITS } from "../data/units.data.js";

const feetAndInches = ["foot", "inch"] as const;

describe("splitUnit", () => {
    it("takes up to 400 fraction digits", () => {
        expect(
            splitUnit({
                value: 1234567.891,
                from: "meter",
                into: ["kilometer", "meter", "millimeter"],
                fractionDigits: 400,
            }),
        ).toMatchObject([
            { value: 1234, unit: "kilometer" },
            { value: 567, unit: "meter" },
            { value: 891, unit: "millimeter" },
        ]);
    });

    it("writes a height in feet and inches, carrying the rounding", () => {
        const height = {
            value: 182.6,
            from: "centimeter",
            into: feetAndInches,
        } as const;

        expect(splitUnit(height)).toEqual([
            { unit: "foot", value: 6 },
            { unit: "inch", value: 0 },
        ]);
        expect(splitUnit({ ...height, fractionDigits: 1 })).toEqual([
            { unit: "foot", value: 5 },
            { unit: "inch", value: 11.9 },
        ]);
    });

    it("writes a weight in stone and pounds", () => {
        expect(
            splitUnit({
                value: 80,
                from: "kilogram",
                into: ["stone", "pound"],
            }),
        ).toEqual([
            { unit: "stone", value: 12 },
            { unit: "pound", value: 8 },
        ]);
    });

    it("lists the largest unit first and counts a unit once", () => {
        expect(
            splitUnit({
                value: 1,
                from: "mile",
                into: ["foot", "yard", "foot"],
            }),
        ).toEqual([
            { unit: "yard", value: 1760 },
            { unit: "foot", value: 0 },
        ]);
    });

    it("splits into three units and into one", () => {
        expect(
            splitUnit({
                value: 5000,
                from: "foot",
                into: ["mile", "yard", "foot"],
            }),
        ).toEqual([
            { unit: "mile", value: 0 },
            { unit: "yard", value: 1666 },
            { unit: "foot", value: 2 },
        ]);
        expect(
            splitUnit({
                value: 100,
                from: "kilometer",
                into: ["mile"],
                fractionDigits: 2,
            }),
        ).toEqual([{ unit: "mile", value: 62.14 }]);
    });

    it("keeps one sign over the parts and never gives -0", () => {
        const parts = splitUnit({
            value: -30,
            from: "centimeter",
            into: feetAndInches,
        });

        expect(parts).toEqual([
            { unit: "foot", value: -1 },
            { unit: "inch", value: 0 },
        ]);
        expect(Object.is(parts![1]!.value, 0)).toBe(true);
    });

    it("adds up and carries for every pair and triple that divides evenly", () => {
        let seed = 7;
        let splits = 0;
        for (const into of getUnitGroups()) {
            const sizes = into
                .map((unit) => ({ unit, size: getExactSize(unit) }))
                .sort((first, second) => (first.size < second.size ? 1 : -1));
            const isEven = sizes.every(
                ({ size }, index) =>
                    index === 0 ||
                    (sizes[index - 1]!.size % size === 0n &&
                        sizes[index - 1]!.size > size),
            );
            const from = sizes[0]!.unit;
            const smallest = sizes.at(-1)!;

            if (!isEven) {
                expect(splitUnit({ value: 1, from, into })).toBeUndefined();
                continue;
            }
            for (let turn = 0; turn < 40; turn += 1) {
                seed = (seed * 48_271) % 2_147_483_647;
                const value = (seed % 10_000) / 1000 - 5;
                const fractionDigits = turn % 3;
                const parts = splitUnit({
                    value,
                    from,
                    into,
                    fractionDigits,
                })!;
                const total = roundNumber({
                    value: convertUnit({ value, from, to: smallest.unit })!,
                    precision: fractionDigits,
                })!;
                const sum = parts.reduce(
                    (result, part, index) =>
                        result +
                        part.value * Number(sizes[index]!.size / smallest.size),
                    0,
                );

                expect(parts.map((part) => part.unit)).toEqual(
                    sizes.map((entry) => entry.unit),
                );
                expect(Math.abs(sum - total)).toBeLessThanOrEqual(
                    Math.abs(total) * 1e-12 + 1e-9,
                );
                parts.slice(1).forEach((part, index) => {
                    expect(Math.abs(part.value)).toBeLessThan(
                        Number(sizes[index]!.size / sizes[index + 1]!.size),
                    );
                });
                splits += 1;
            }
        }

        expect(splits).toBeGreaterThan(1000);
    });

    it.each([
        [5, "meter", ["meter", "foot"]],
        [7.5, "kilometer", ["mile", "kilometer"]],
        [32.5, "centimeter", ["inch", "centimeter"]],
        [29.9, "cubic-foot", ["cubic-foot", "gallon"]],
        [1, "bar", ["millibar", "hectopascal"]],
        [1, "bar", ["hectopascal", "millibar"]],
    ] as const)(
        "has no answer for %s %s into units that do not divide evenly: %j",
        (value, from, into) => {
            expect(splitUnit({ value, from, into })).toBeUndefined();
        },
    );

    it.each(["feet", "toString", "__proto__"])(
        "has no answer for the unit name %s",
        (name) => {
            const unit = name as "foot";

            expect(
                splitUnit({ value: 1, from: "meter", into: [unit, "inch"] }),
            ).toBeUndefined();
            expect(
                splitUnit({ value: 1, from: "meter", into: [unit] }),
            ).toBeUndefined();
            expect(
                splitUnit({ value: 1, from: unit, into: ["inch"] }),
            ).toBeUndefined();
        },
    );

    it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_VALUE])(
        "has no answer for %s",
        (value) => {
            expect(
                splitUnit({ value, from: "mile", into: ["inch"] }),
            ).toBeUndefined();
        },
    );

    it.each([-1, 0.5, 401, Number.NaN])(
        "has no answer for %s fraction digits",
        (fractionDigits) => {
            expect(
                splitUnit({
                    value: 1,
                    from: "foot",
                    into: ["inch"],
                    fractionDigits,
                }),
            ).toBeUndefined();
        },
    );

    it("has no answer without a unit, across kinds or for temperature", () => {
        expect(splitUnit({ value: 1, from: "foot", into: [] })).toBeUndefined();
        expect(
            // @ts-expect-error A mass is not a length.
            splitUnit({ value: 1, from: "foot", into: ["pound"] }),
        ).toBeUndefined();
        expect(
            // @ts-expect-error The units of `into` are of one kind.
            splitUnit({ value: 1, from: "foot", into: ["inch", "pound"] }),
        ).toBeUndefined();
        expect(
            // @ts-expect-error Temperatures do not add up.
            splitUnit({ value: 1, from: "celsius", into: ["kelvin"] }),
        ).toBeUndefined();
    });
});

/** Every pair and triple of units of one kind that can be split. */
function getUnitGroups(): SplittableUnitType[][] {
    const units = (Object.keys(UNITS) as SplittableUnitType[]).filter(
        (unit) => !["temperature", "fuel"].includes(UNITS[unit].kind),
    );

    return units.flatMap((first, index) =>
        units.slice(index + 1).flatMap((second, offset) => {
            if (UNITS[second].kind !== UNITS[first].kind) return [];

            const thirds = units
                .slice(index + offset + 2)
                .filter((third) => UNITS[third].kind === UNITS[first].kind);

            return [
                [first, second],
                ...thirds.map((third) => [first, second, third]),
            ];
        }),
    ) as SplittableUnitType[][];
}

/** A unit's size as a whole number of 1e-30 base units, without rounding. */
function getExactSize(unit: SplittableUnitType): bigint {
    const definition = UNITS[unit] as { factor: number; divisor?: number };
    const factor = readExact(definition.factor);
    const divisor = readExact(definition.divisor ?? 1);

    return (factor * 10n ** 30n) / divisor;
}

/** A factor as a whole number of 1e-30, read from its decimal text. */
function readExact(value: number): bigint {
    const [mantissa = "", exponent = "0"] = String(value).split("e");
    const [whole = "", fraction = ""] = mantissa.split(".");
    const places = 30 - fraction.length + Number(exponent);

    return BigInt(`${whole}${fraction}`) * 10n ** BigInt(places);
}
