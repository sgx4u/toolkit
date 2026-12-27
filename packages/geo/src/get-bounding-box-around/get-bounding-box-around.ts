import { assertLength, readCoordinate } from "../utils/assert.util.js";
import { growBox } from "../utils/box.util.js";
import { toMeters } from "../utils/unit.util.js";
import type { BoundingBoxType } from "../types/geo.type.js";
import type { GetBoundingBoxAroundArgumentsType } from "./get-bounding-box-around.type.js";

/**
 * Gives the smallest box that holds a circle on the earth, as a first filter
 * for a "within this radius" query.
 *
 * The box has corners outside the circle, so check the distance of each result
 * too. A circle that reaches a pole spans every longitude, and one over the
 * antimeridian gives a box with `west` greater than `east`.
 *
 * @throws {RangeError} When the centre is not a coordinate or `radius` is not
 * a finite number of 0 or more.
 * @example
 * getBoundingBoxAround({ center: { latitude: 0, longitude: 179.9 }, radius: 100, unit: "kilometer" }) // { south: -0.899320363724538, west: 179.00067963627546, north: 0.899320363724538, east: -179.20067963627545 }
 * @see {@link isInBoundingBox} Tests a place against the box.
 * @see {@link getGeohashRanges} Gives database ranges for the same circle.
 */
export function getBoundingBoxAround({
    center,
    radius,
    unit = "meter",
}: GetBoundingBoxAroundArgumentsType): BoundingBoxType {
    const functionName = "getBoundingBoxAround";
    const { latitude, longitude } = readCoordinate(center, {
        functionName,
        argument: "center",
    });
    assertLength(radius, { functionName, argument: "radius" });

    return growBox(
        { south: latitude, west: longitude, north: latitude, east: longitude },
        toMeters(radius, unit),
    );
}
