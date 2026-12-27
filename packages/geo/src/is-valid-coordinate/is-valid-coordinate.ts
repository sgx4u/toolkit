import type { CoordinateType } from "../types/geo.type.js";

/**
 * Checks that a value from outside is a coordinate: an object with a latitude
 * from -90 to 90 and a longitude from -180 to 180.
 *
 * Both must be numbers, so text such as `"48.85"` gives `false`. Other fields
 * do not matter. The other functions of the package also take a longitude
 * outside -180 to 180 and wrap it.
 *
 * @example
 * isValidCoordinate({ latitude: 48.8584, longitude: 2.2945 }) // true
 * isValidCoordinate({ latitude: 2.2945, longitude: 248.8584 }) // false
 * @see {@link parseCoordinate} Reads a coordinate from text.
 */
export function isValidCoordinate(value: unknown): value is CoordinateType {
    if (typeof value !== "object" || value === null) return false;
    const { latitude, longitude } = value as Record<string, unknown>;

    return (
        typeof latitude === "number" &&
        typeof longitude === "number" &&
        Math.abs(latitude) <= 90 &&
        Math.abs(longitude) <= 180
    );
}
