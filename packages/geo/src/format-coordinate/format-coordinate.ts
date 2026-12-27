import { assertWholeNumber, readCoordinate } from "../utils/assert.util.js";
import type { FormatCoordinateArgumentsType } from "./format-coordinate.type.js";

/**
 * Writes a coordinate as text, latitude first, such as `48.858400, 2.294500`
 * or `48°51′30.2″N, 2°17′40.2″E`.
 *
 * Every value has exactly `precision` decimal places. Seconds that round to 60
 * carry into the minutes. A value that rounds to zero is north or east and has
 * no minus sign.
 *
 * @throws {RangeError} When the latitude is not from -90 to 90, the longitude
 * is not finite, or `precision` is not a whole number from 0 to 10.
 * @example
 * formatCoordinate({ coordinate: { latitude: 48.8584, longitude: 2.2945 }, precision: 4 }) // "48.8584, 2.2945"
 * formatCoordinate({ coordinate: { latitude: 48.8584, longitude: 2.2945 }, format: "degreesMinutesSeconds" }) // "48°51′30.2″N, 2°17′40.2″E"
 * @see {@link parseCoordinate} Reads the text back.
 */
export function formatCoordinate({
    coordinate,
    format = "decimal",
    precision = format === "decimal" ? 6 : 1,
}: FormatCoordinateArgumentsType): string {
    const functionName = "formatCoordinate";
    const { latitude, longitude } = readCoordinate(coordinate, {
        functionName,
        argument: "coordinate",
    });
    assertWholeNumber(precision, {
        functionName,
        argument: "precision",
        lower: 0,
        upper: 10,
    });
    if (format === "decimal") {
        return `${writeDecimal(latitude, precision)}, ${writeDecimal(longitude, precision)}`;
    }

    return `${writeSexagesimal(latitude, { precision, hemispheres: "NS" })}, ${writeSexagesimal(longitude, { precision, hemispheres: "EW" })}`;
}

/** Writes signed decimal degrees without a negative zero. */
function writeDecimal(value: number, precision: number): string {
    const text = value.toFixed(precision);

    return Number(text) === 0 ? (0).toFixed(precision) : text;
}

/** Writes degrees, minutes and seconds with the letter of the hemisphere. */
function writeSexagesimal(
    value: number,
    { precision, hemispheres }: { precision: number; hemispheres: string },
): string {
    const scale = 10 ** precision;
    // Rounding the whole value first carries 59.95″ into the next minute.
    const total = Math.round(Math.abs(value) * 3600 * scale);
    const degrees = Math.floor(total / (3600 * scale));
    const minutes = Math.floor(total / (60 * scale)) % 60;
    const seconds = ((total % (60 * scale)) / scale).toFixed(precision);
    const letter = hemispheres.charAt(value < 0 && total > 0 ? 1 : 0);

    return `${degrees}°${minutes}′${seconds}″${letter}`;
}
