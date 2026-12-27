import { assertWholeNumber, readCoordinate } from "../utils/assert.util.js";
import { getCell, longestGeohash, writeCell } from "../utils/geohash.util.js";
import type { EncodeGeohashArgumentsType } from "./encode-geohash.type.js";

/**
 * Writes a place as a geohash, a short text where nearby places usually share
 * their first characters.
 *
 * A geohash names a cell, not a point. A place on the line between two cells
 * takes the northern or eastern one. The antimeridian is the exception:
 * longitude 180 takes the cell west of it and -180 the cell east of it.
 *
 * @throws {RangeError} When the place is not a coordinate or `length` is not a
 * whole number from 1 to 20.
 * @example
 * encodeGeohash({ coordinate: { latitude: 57.64911, longitude: 10.40744 }, length: 11 }) // "u4pruydqqvj"
 * @see {@link decodeGeohash} Reads it back.
 * @see {@link getGeohashRanges} Searches a database by geohash.
 */
export function encodeGeohash({
    coordinate,
    length = 9,
}: EncodeGeohashArgumentsType): string {
    const functionName = "encodeGeohash";
    const point = readCoordinate(coordinate, {
        functionName,
        argument: "coordinate",
    });
    assertWholeNumber(length, {
        functionName,
        argument: "length",
        lower: 1,
        upper: longestGeohash,
    });

    return writeCell(getCell(point, length));
}
