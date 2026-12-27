import { assertBoundingBox, assertLength } from "../utils/assert.util.js";
import { growBox } from "../utils/box.util.js";
import { toMeters } from "../utils/unit.util.js";
import type { BoundingBoxType } from "../types/geo.type.js";
import type { ExpandBoundingBoxArgumentsType } from "./expand-bounding-box.type.js";

/**
 * Grows a box so that it holds every place within a distance of it, as for a
 * margin round a map view.
 *
 * The longitudes grow by what the distance needs at the latitude of the box
 * farthest from the equator. With a distance above 0, a box that reaches a pole
 * spans every longitude. The given box is not changed.
 *
 * @throws {RangeError} When the box has a side out of range or `south` above
 * `north`, or `distance` is not a finite number of 0 or more.
 * @example
 * expandBoundingBox({ box: { south: 0, west: 10, north: 0, east: 20 }, distance: 111.1950802335329, unit: "kilometer" }) // { south: -1, west: 9, north: 1, east: 21 }
 * @see {@link getBoundingBox} Makes a box from places.
 */
export function expandBoundingBox({
    box,
    distance,
    unit = "meter",
}: ExpandBoundingBoxArgumentsType): BoundingBoxType {
    const functionName = "expandBoundingBox";
    assertBoundingBox(box, { functionName, argument: "box" });
    assertLength(distance, { functionName, argument: "distance" });
    if (distance === 0) return { ...box };

    return growBox(box, toMeters(distance, unit));
}
