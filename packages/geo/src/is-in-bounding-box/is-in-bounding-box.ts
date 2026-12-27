import { assertBoundingBox, readCoordinate } from "../utils/assert.util.js";
import type { IsInBoundingBoxArgumentsType } from "./is-in-bounding-box.type.js";

/**
 * Tells whether a place is inside a box, its edges included.
 *
 * A pole is inside every box that reaches its latitude.
 *
 * @throws {RangeError} When the place is not a coordinate or the box has a
 * side out of range or `south` above `north`.
 * @example
 * isInBoundingBox({ coordinate: { latitude: -16, longitude: 179.5 }, box: { south: -20, west: 175, north: -10, east: -175 } }) // true
 * @see {@link doBoundingBoxesIntersect} Tests two boxes.
 * @see {@link isPointInPolygon} Tests an area of any shape.
 */
export function isInBoundingBox({
    coordinate,
    box,
}: IsInBoundingBoxArgumentsType): boolean {
    const functionName = "isInBoundingBox";
    const { latitude, longitude } = readCoordinate(coordinate, {
        functionName,
        argument: "coordinate",
    });
    assertBoundingBox(box, { functionName, argument: "box" });
    if (latitude < box.south || latitude > box.north) return false;
    if (Math.abs(latitude) === 90) return true;
    // 180 and -180 are one meridian.
    const names = Math.abs(longitude) === 180 ? [-180, 180] : [longitude];

    return names.some((name) =>
        box.west <= box.east
            ? name >= box.west && name <= box.east
            : name >= box.west || name <= box.east,
    );
}
