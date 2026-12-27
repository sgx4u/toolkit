import { describe, expect, it } from "vitest";
import type { UnitType } from "../types/unit.type.js";
import { UNITS } from "../data/units.data.js";
import { convertUnit } from "./convert-unit.js";

/**
 * Published conversion values, one row for each unit: `value` of `from` is
 * `expected` of `to`. Sources: NIST SP 811 appendix B, NIST Handbook 44
 * appendix C and the UK Units of Measurement Regulations 1995.
 */
const published: [number, UnitType, UnitType, number][] = [
    [1, "millimeter", "meter", 0.001],
    [1, "inch", "centimeter", 2.54],
    [1, "foot", "meter", 0.3048],
    [1, "yard", "meter", 0.9144],
    [1, "mile", "kilometer", 1.609344],
    [1, "nautical-mile", "meter", 1852],
    [1, "kilometer", "meter", 1000],
    [1, "centimeter", "millimeter", 10],

    [1, "square-centimeter", "square-meter", 0.0001],
    [1, "square-inch", "square-centimeter", 6.4516],
    [1, "square-foot", "square-meter", 0.09290304],
    [1, "square-yard", "square-foot", 9],
    [1, "acre", "square-meter", 4046.8564224],
    [1, "square-mile", "acre", 640],
    [1, "hectare", "square-meter", 10_000],
    [1, "square-kilometer", "hectare", 100],

    [1, "milliliter", "cubic-centimeter", 1],
    [1, "centiliter", "milliliter", 10],
    [1, "cubic-meter", "liter", 1000],
    [1, "cubic-inch", "milliliter", 16.387064],
    [1, "cubic-foot", "cubic-inch", 1728],
    [1, "gallon", "cubic-inch", 231],
    [1, "gallon", "liter", 3.785411784],
    [1, "quart-us", "liter", 0.946352946],
    [1, "pint-us", "fluid-ounce", 16],
    [1, "cup-us", "fluid-ounce", 8],
    [1, "fluid-ounce", "milliliter", 29.5735295625],
    [1, "tablespoon-us", "teaspoon-us", 3],
    [1, "fluid-ounce", "tablespoon-us", 2],
    [1, "teaspoon-us", "milliliter", 4.92892159375],
    [1, "gallon-imperial", "liter", 4.54609],
    [1, "quart-imperial", "liter", 1.1365225],
    [1, "pint-imperial", "fluid-ounce-imperial", 20],
    [1, "fluid-ounce-imperial", "milliliter", 28.4130625],

    [1, "microgram", "milligram", 0.001],
    [1, "milligram", "gram", 0.001],
    [1, "gram", "kilogram", 0.001],
    [1, "pound", "kilogram", 0.45359237],
    [1, "ounce", "gram", 28.349523125],
    [1, "stone", "pound", 14],
    [1, "ton-us", "pound", 2000],
    [1, "ton-imperial", "pound", 2240],
    [1, "tonne", "kilogram", 1000],

    [0, "celsius", "fahrenheit", 32],
    [100, "celsius", "fahrenheit", 212],
    [-40, "fahrenheit", "celsius", -40],
    [0, "kelvin", "celsius", -273.15],
    [0, "kelvin", "fahrenheit", -459.67],
    [98.6, "fahrenheit", "kelvin", 310.15],
    [36.6, "celsius", "fahrenheit", 97.88],

    [1, "kilometer-per-hour", "meter-per-second", 0.2777777777777778],
    [1, "mile-per-hour", "kilometer-per-hour", 1.609344],
    [1, "knot", "kilometer-per-hour", 1.852],
    [1, "foot-per-second", "meter-per-second", 0.3048],
    [72, "kilometer-per-hour", "meter-per-second", 20],

    [1, "atmosphere", "pascal", 101_325],
    [1, "atmosphere", "hectopascal", 1013.25],
    [1, "bar", "kilopascal", 100],
    [1, "millibar", "hectopascal", 1],
    [1, "pound-force-per-square-inch", "pascal", 6894.757293168362],
    [1, "millimeter-ofhg", "pascal", 133.322387415],
    [1, "inch-ofhg", "millimeter-ofhg", 25.4],

    [1, "calorie", "joule", 4.184],
    [1, "kilocalorie", "kilojoule", 4.184],
    [1, "watt-hour", "joule", 3600],
    [1, "kilowatt-hour", "kilojoule", 3600],
    [1, "british-thermal-unit", "joule", 1055.05585262],

    [1, "kilowatt", "watt", 1000],
    [1, "megawatt", "kilowatt", 1000],
    [1, "horsepower", "watt", 745.6998715822702],
    [3, "horsepower", "watt", 2237.099614746811],

    [1, "mile-per-gallon", "liter-per-100-kilometer", 235.21458333333334],
    [
        1,
        "mile-per-gallon-imperial",
        "liter-per-100-kilometer",
        282.48093633182214,
    ],
    [8, "liter-per-100-kilometer", "kilometer-per-liter", 12.5],
    [12.5, "kilometer-per-liter", "liter-per-100-kilometer", 8],
];

describe("convertUnit", () => {
    it("gives undefined for a temperature too large for a number", () => {
        expect(
            convertUnit({
                value: Number.MAX_VALUE,
                from: "celsius",
                to: "fahrenheit",
            }),
        ).toBeUndefined();
    });

    it.each(published)("writes %s %s in %s", (value, from, to, expected) => {
        // The kind of `to` is not known to the types in a table.
        const result = convertUnit({ value, from, to: to as never });

        expect(result).toBe(expected);
    });

    it("has a published value for every unit", () => {
        const covered = new Set(
            published.flatMap(([, from, to]) => [from, to]),
        );

        expect([...covered].sort()).toEqual(Object.keys(UNITS).sort());
    });

    it("comes back from a round trip between any two units of a kind", () => {
        const names = Object.keys(UNITS) as UnitType[];
        let seed = 1;
        for (const from of names) {
            for (const to of names) {
                if (UNITS[from].kind !== UNITS[to].kind) continue;

                seed = (seed * 48_271) % 2_147_483_647;
                const value = (seed % 2_000_000) / 1000 + 0.001;
                const there = convertUnit({ value, from, to: to as never })!;
                const back = convertUnit({
                    value: there,
                    from: to,
                    to: from as never,
                })!;

                expect(Math.abs(back - value), `${from} ${to}`).toBeLessThan(
                    1e-9,
                );
            }
        }
    });

    it("keeps a value in its own unit, 0 included", () => {
        const unit = "liter-per-100-kilometer";

        expect(convertUnit({ value: 0, from: unit, to: unit })).toBe(0);
        expect(convertUnit({ value: -0.1, from: "meter", to: "meter" })).toBe(
            -0.1,
        );
    });

    it("has no answer where the conversion divides by 0", () => {
        const from = "liter-per-100-kilometer";

        expect(
            convertUnit({ value: 0, from, to: "mile-per-gallon" }),
        ).toBeUndefined();
        expect(
            convertUnit({ value: 0, from: "mile-per-gallon", to: from }),
        ).toBeUndefined();
        expect(
            convertUnit({ value: 0, from, to: "kilometer-per-liter" }),
        ).toBeUndefined();
    });

    it.each([Number.NaN, Number.POSITIVE_INFINITY, -Number.MAX_VALUE])(
        "has no answer for %s",
        (value) => {
            expect(
                convertUnit({ value, from: "mile", to: "millimeter" }),
            ).toBeUndefined();
        },
    );

    it("refuses units of two kinds in the types and at run time", () => {
        const result = convertUnit({
            value: 1,
            from: "kilogram",
            // @ts-expect-error A mass is not a length.
            to: "meter",
        });

        expect(result).toBeUndefined();
    });

    it("has no answer for a name it does not know", () => {
        const from = "parsec" as UnitType;

        expect(
            convertUnit({ value: 1, from, to: "meter" as never }),
        ).toBeUndefined();
        expect(
            convertUnit({ value: 1, from, to: from as never }),
        ).toBeUndefined();
    });

    it.each([
        [207.3, "square-mile", "acre", 132_672],
        [65.19, "square-mile", "square-inch", 261_704_577_024],
        [132_672, "acre", "square-mile", 207.3],
    ] as const)(
        "converts %s %s to %s with no rounding left over",
        (value, from, to, result) => {
            expect(convertUnit({ value, from, to })).toBe(result);
        },
    );

    // The numbers nearest to the exact fractions, worked out with whole numbers.
    it.each([
        [23.796462709189136, 20.678560735560087],
        [60.39200385961945, 52.47921655478154],
    ])("rounds %s miles per hour in knots only once", (value, knots) => {
        expect(convertUnit({ value, from: "mile-per-hour", to: "knot" })).toBe(
            knots,
        );
    });

    it.each(["feet", "toString", "__proto__"])(
        "has no answer for the unit name %s",
        (name) => {
            const unit = name as "foot";

            expect(
                convertUnit({ value: 1, from: unit, to: unit }),
            ).toBeUndefined();
            expect(
                convertUnit({ value: 1, from: "foot", to: unit }),
            ).toBeUndefined();
        },
    );

    it("gives names that Intl reads", () => {
        const names: UnitType[] = [
            "kilometer",
            "fahrenheit",
            "fluid-ounce",
            "gallon",
            "stone",
            "acre",
            "mile-per-hour",
            "mile-per-gallon",
            "kilometer-per-liter",
        ];

        for (const unit of names) {
            expect(() =>
                new Intl.NumberFormat("en", { style: "unit", unit }).format(1),
            ).not.toThrow();
        }
    });

    it("has no answer for an infinite value in its own unit", () => {
        expect(
            convertUnit({ value: Infinity, from: "meter", to: "meter" }),
        ).toBeUndefined();
    });
});
