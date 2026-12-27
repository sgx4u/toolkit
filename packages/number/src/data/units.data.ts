import type { UnitType } from "../types/unit.type.js";

/** A unit that is a ratio of the base unit of its kind. */
export type RatioDefinitionType = {
    kind:
        | "length"
        | "area"
        | "volume"
        | "mass"
        | "speed"
        | "pressure"
        | "energy"
        | "power"
        | "fuel";
    /** One of the unit is `factor * times / divisor` base units. */
    factor: number;
    /** A second factor, for a product with more digits than a number holds. */
    times?: number;
    divisor?: number;
    /** The base value is `factor` divided by the value, not times it. */
    isInverse?: boolean;
};

/** A unit of temperature. */
export type TemperatureDefinitionType = {
    kind: "temperature";
    /** The freezing point of water in this unit. */
    freezing: number;
    /** The size of one degree, in ninths of a kelvin. */
    size: number;
};

/**
 * Every unit, from exact definitions: NIST SP 811 appendix B, the 1959
 * international yard and pound agreement (yard 0.9144 m, pound 0.45359237 kg),
 * the US gallon of 231 cubic inches and the imperial gallon of 4.54609 L.
 * Base units: meter, square meter, liter, kilogram, meter per second, pascal,
 * joule, watt and kilometer per liter.
 */
export const UNITS: Record<
    UnitType,
    RatioDefinitionType | TemperatureDefinitionType
> = {
    millimeter: { kind: "length", factor: 0.001 },
    centimeter: { kind: "length", factor: 0.01 },
    meter: { kind: "length", factor: 1 },
    kilometer: { kind: "length", factor: 1000 },
    inch: { kind: "length", factor: 0.0254 },
    foot: { kind: "length", factor: 0.3048 },
    yard: { kind: "length", factor: 0.9144 },
    mile: { kind: "length", factor: 1609.344 },
    "nautical-mile": { kind: "length", factor: 1852 },

    "square-centimeter": { kind: "area", factor: 0.0001 },
    "square-meter": { kind: "area", factor: 1 },
    hectare: { kind: "area", factor: 10_000 },
    "square-kilometer": { kind: "area", factor: 1_000_000 },
    "square-inch": { kind: "area", factor: 0.00064516 },
    "square-foot": { kind: "area", factor: 0.09290304 },
    "square-yard": { kind: "area", factor: 0.83612736 },
    acre: { kind: "area", factor: 4046.8564224 },
    "square-mile": { kind: "area", factor: 2_589_988.110336 },

    milliliter: { kind: "volume", factor: 0.001 },
    centiliter: { kind: "volume", factor: 0.01 },
    liter: { kind: "volume", factor: 1 },
    "cubic-centimeter": { kind: "volume", factor: 0.001 },
    "cubic-meter": { kind: "volume", factor: 1000 },
    "cubic-inch": { kind: "volume", factor: 0.016387064 },
    "cubic-foot": { kind: "volume", factor: 28.316846592 },
    "teaspoon-us": { kind: "volume", factor: 0.00492892159375 },
    "tablespoon-us": { kind: "volume", factor: 0.01478676478125 },
    "fluid-ounce": { kind: "volume", factor: 0.0295735295625 },
    "cup-us": { kind: "volume", factor: 0.2365882365 },
    "pint-us": { kind: "volume", factor: 0.473176473 },
    "quart-us": { kind: "volume", factor: 0.946352946 },
    gallon: { kind: "volume", factor: 3.785411784 },
    "fluid-ounce-imperial": { kind: "volume", factor: 0.0284130625 },
    "pint-imperial": { kind: "volume", factor: 0.56826125 },
    "quart-imperial": { kind: "volume", factor: 1.1365225 },
    "gallon-imperial": { kind: "volume", factor: 4.54609 },

    microgram: { kind: "mass", factor: 0.000000001 },
    milligram: { kind: "mass", factor: 0.000001 },
    gram: { kind: "mass", factor: 0.001 },
    kilogram: { kind: "mass", factor: 1 },
    tonne: { kind: "mass", factor: 1000 },
    ounce: { kind: "mass", factor: 0.028349523125 },
    pound: { kind: "mass", factor: 0.45359237 },
    stone: { kind: "mass", factor: 6.35029318 },
    "ton-us": { kind: "mass", factor: 907.18474 },
    "ton-imperial": { kind: "mass", factor: 1016.0469088 },

    celsius: { kind: "temperature", freezing: 0, size: 9 },
    fahrenheit: { kind: "temperature", freezing: 32, size: 5 },
    kelvin: { kind: "temperature", freezing: 273.15, size: 9 },

    "meter-per-second": { kind: "speed", factor: 1 },
    "kilometer-per-hour": { kind: "speed", factor: 1000, divisor: 3600 },
    "mile-per-hour": { kind: "speed", factor: 0.44704 },
    "foot-per-second": { kind: "speed", factor: 0.3048 },
    knot: { kind: "speed", factor: 1852, divisor: 3600 },

    pascal: { kind: "pressure", factor: 1 },
    hectopascal: { kind: "pressure", factor: 100 },
    kilopascal: { kind: "pressure", factor: 1000 },
    millibar: { kind: "pressure", factor: 100 },
    bar: { kind: "pressure", factor: 100_000 },
    atmosphere: { kind: "pressure", factor: 101_325 },
    // A pound of force (0.45359237 kg at 9.80665 m/s²) on a square inch.
    "pound-force-per-square-inch": {
        kind: "pressure",
        factor: 4.4482216152605,
        divisor: 0.00064516,
    },
    // The conventional column of mercury: 13595.1 kg/m³ at 9.80665 m/s².
    "millimeter-ofhg": { kind: "pressure", factor: 133.322387415 },
    "inch-ofhg": { kind: "pressure", factor: 3386.388640341 },

    joule: { kind: "energy", factor: 1 },
    kilojoule: { kind: "energy", factor: 1000 },
    // The thermochemical calorie.
    calorie: { kind: "energy", factor: 4.184 },
    kilocalorie: { kind: "energy", factor: 4184 },
    "watt-hour": { kind: "energy", factor: 3600 },
    "kilowatt-hour": { kind: "energy", factor: 3_600_000 },
    // The International Table Btu.
    "british-thermal-unit": { kind: "energy", factor: 1055.05585262 },

    watt: { kind: "power", factor: 1 },
    kilowatt: { kind: "power", factor: 1000 },
    megawatt: { kind: "power", factor: 1_000_000 },
    // The mechanical horsepower: 550 foot pounds-force a second, and 550 feet
    // are 167.64 meters.
    horsepower: { kind: "power", factor: 4.4482216152605, times: 167.64 },

    "liter-per-100-kilometer": { kind: "fuel", factor: 100, isInverse: true },
    "kilometer-per-liter": { kind: "fuel", factor: 1 },
    "mile-per-gallon": {
        kind: "fuel",
        factor: 1.609344,
        divisor: 3.785411784,
    },
    "mile-per-gallon-imperial": {
        kind: "fuel",
        factor: 1.609344,
        divisor: 4.54609,
    },
};
