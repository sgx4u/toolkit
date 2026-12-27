import { assertWholeNumber, readPath } from "../utils/assert.util.js";
import type { EncodePolylineArgumentsType } from "./encode-polyline.type.js";

/**
 * Writes a path in the encoded polyline format of Google Maps, a short text for
 * storing or sending a route.
 *
 * Each point is rounded to `precision` decimal places. An empty path gives an
 * empty text. Read it with the same precision.
 *
 * @throws {RangeError} When a point is not a coordinate or `precision` is not
 * a whole number from 0 to 10.
 * @example
 * encodePolyline({ path: [{ latitude: 38.5, longitude: -120.2 }, { latitude: 40.7, longitude: -120.95 }, { latitude: 43.252, longitude: -126.453 }] }) // "_p~iF~ps|U_ulLnnqC_mqNvxq`@"
 * @see {@link decodePolyline} Reads it back.
 * @see {@link simplifyPath} Shortens a path before writing it.
 */
export function encodePolyline({
    path,
    precision = 5,
}: EncodePolylineArgumentsType): string {
    const functionName = "encodePolyline";
    const points = readPath(path, { functionName, argument: "path" });
    assertWholeNumber(precision, {
        functionName,
        argument: "precision",
        lower: 0,
        upper: 10,
    });
    const scale = 10 ** precision;
    let previousLatitude = 0;
    let previousLongitude = 0;
    let text = "";
    for (const point of points) {
        const latitude = roundHalfAway(point.latitude * scale);
        const longitude = roundHalfAway(point.longitude * scale);
        text +=
            writeNumber(latitude - previousLatitude) +
            writeNumber(longitude - previousLongitude);
        previousLatitude = latitude;
        previousLongitude = longitude;
    }

    return text;
}

/** Rounds to a whole number, with halves away from zero as Google does. */
function roundHalfAway(value: number): number {
    return Math.sign(value) * Math.round(Math.abs(value));
}

/** Writes one difference in groups of five bits, lowest first. */
function writeNumber(value: number): string {
    // The sign goes into the lowest bit. No bit operators: they stop at 32.
    let left = value < 0 ? -2 * value - 1 : 2 * value;
    let text = "";
    while (left >= 32) {
        text += String.fromCharCode((left % 32) + 95);
        left = Math.floor(left / 32);
    }

    return text + String.fromCharCode(left + 63);
}
