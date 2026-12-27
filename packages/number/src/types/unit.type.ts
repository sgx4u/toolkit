/** A unit of length. */
export type LengthUnitType =
    | "millimeter"
    | "centimeter"
    | "meter"
    | "kilometer"
    | "inch"
    | "foot"
    | "yard"
    | "mile"
    | "nautical-mile";

/** A unit of area. */
export type AreaUnitType =
    | "square-centimeter"
    | "square-meter"
    | "hectare"
    | "square-kilometer"
    | "square-inch"
    | "square-foot"
    | "square-yard"
    | "acre"
    | "square-mile";

/**
 * A unit of volume. `"fluid-ounce"` and `"gallon"` are the US measures, as in
 * `Intl`; every imperial measure ends in `-imperial`.
 */
export type VolumeUnitType =
    | "milliliter"
    | "centiliter"
    | "liter"
    | "cubic-centimeter"
    | "cubic-meter"
    | "cubic-inch"
    | "cubic-foot"
    | "teaspoon-us"
    | "tablespoon-us"
    | "fluid-ounce"
    | "cup-us"
    | "pint-us"
    | "quart-us"
    | "gallon"
    | "fluid-ounce-imperial"
    | "pint-imperial"
    | "quart-imperial"
    | "gallon-imperial";

/** A unit of mass. A `"tonne"` is 1000 kg; the two other tons say which. */
export type MassUnitType =
    | "microgram"
    | "milligram"
    | "gram"
    | "kilogram"
    | "tonne"
    | "ounce"
    | "pound"
    | "stone"
    | "ton-us"
    | "ton-imperial";

/** A unit of temperature. */
export type TemperatureUnitType = "celsius" | "fahrenheit" | "kelvin";

/** A unit of speed. */
export type SpeedUnitType =
    | "meter-per-second"
    | "kilometer-per-hour"
    | "mile-per-hour"
    | "foot-per-second"
    | "knot";

/** A unit of pressure. */
export type PressureUnitType =
    | "pascal"
    | "hectopascal"
    | "kilopascal"
    | "millibar"
    | "bar"
    | "atmosphere"
    | "pound-force-per-square-inch"
    | "millimeter-ofhg"
    | "inch-ofhg";

/**
 * A unit of energy. `"calorie"` is the small one; the calorie of a food label
 * is `"kilocalorie"`.
 */
export type EnergyUnitType =
    | "joule"
    | "kilojoule"
    | "calorie"
    | "kilocalorie"
    | "watt-hour"
    | "kilowatt-hour"
    | "british-thermal-unit";

/** A unit of power. */
export type PowerUnitType = "watt" | "kilowatt" | "megawatt" | "horsepower";

/**
 * A unit of fuel use. `"mile-per-gallon"` uses the US gallon, as in `Intl`.
 */
export type FuelUnitType =
    | "liter-per-100-kilometer"
    | "kilometer-per-liter"
    | "mile-per-gallon"
    | "mile-per-gallon-imperial";

/**
 * A unit name. It is the identifier `Intl.NumberFormat` uses where `Intl` has
 * one, and a name in the same style where it has none.
 */
export type UnitType =
    | LengthUnitType
    | AreaUnitType
    | VolumeUnitType
    | MassUnitType
    | TemperatureUnitType
    | SpeedUnitType
    | PressureUnitType
    | EnergyUnitType
    | PowerUnitType
    | FuelUnitType;

/** Every unit that measures the same thing as `Unit`. */
export type SameKindUnitType<Unit extends UnitType> =
    Unit extends LengthUnitType
        ? LengthUnitType
        : Unit extends AreaUnitType
          ? AreaUnitType
          : Unit extends VolumeUnitType
            ? VolumeUnitType
            : Unit extends MassUnitType
              ? MassUnitType
              : Unit extends TemperatureUnitType
                ? TemperatureUnitType
                : Unit extends SpeedUnitType
                  ? SpeedUnitType
                  : Unit extends PressureUnitType
                    ? PressureUnitType
                    : Unit extends EnergyUnitType
                      ? EnergyUnitType
                      : Unit extends PowerUnitType
                        ? PowerUnitType
                        : FuelUnitType;
