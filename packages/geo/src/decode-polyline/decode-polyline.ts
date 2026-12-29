import { assertWholeNumber } from "../utils/assert.util.js";
import type { CoordinateType } from "../types/geo.type.js";
import type { DecodePolylineArgumentsType } from "./decode-polyline.type.js";

/** The most groups one number takes at precision 10. */
const mostGroups = 9;

/**
 * Reads the path of an encoded polyline, as a directions service sends it.
 *
 * Text that is not a polyline gives `undefined`: a character outside the
 * format, a number cut short, a point without its longitude or a place outside
 * the earth. A wrong precision often shows that way too. An empty text gives an
 * empty path.
 *
 * @throws {RangeError} When `precision` is not a whole number from 0 to 10.
 * @example
 * decodePolyline({ polyline: "_p~iF~ps|U_ulLnnqC" }) // [{ latitude: 38.5, longitude: -120.2 }, { latitude: 40.7, longitude: -120.95 }]
 * @see {@link encodePolyline} Writes a polyline.
 */
export function decodePolyline({
    polyline,
    precision = 5,
}: DecodePolylineArgumentsType): CoordinateType[] | undefined {
    assertWholeNumber(precision, {
        functionName: "decodePolyline",
        argument: "precision",
        lower: 0,
        upper: 10,
    });
    const numbers = readNumbers(polyline);
    if (!numbers || numbers.length % 2 !== 0) return undefined;
    const scale = 10 ** precision;
    const path: CoordinateType[] = [];
    let latitude = 0;
    let longitude = 0;
    for (let index = 0; index < numbers.length; index += 2) {
        latitude += numbers[index]!;
        longitude += numbers[index + 1]!;
        if (
            Math.abs(latitude) > 90 * scale ||
            Math.abs(longitude) > 180 * scale
        ) {
            return undefined;
        }

        path.push({
            latitude: latitude / scale,
            longitude: longitude / scale,
        });
    }

    return path;
}

/** Reads the differences the text holds, or `undefined` when it is broken. */
function readNumbers(polyline: string): number[] | undefined {
    const numbers: number[] = [];
    let value = 0;
    let groups = 0;
    for (let index = 0; index < polyline.length; index += 1) {
        const code = polyline.charCodeAt(index) - 63;
        if (code < 0 || code > 63 || groups === mostGroups) return undefined;
        value += (code % 32) * 32 ** groups;
        groups += 1;
        // A group of 32 or more says that another follows.
        if (code >= 32) continue;
        numbers.push(value % 2 === 0 ? value / 2 : -(value + 1) / 2);
        value = 0;
        groups = 0;
    }

    return groups === 0 ? numbers : undefined;
}
