import { earthRadius } from "../constants/earth.constants.js";
import { readPolygons } from "../utils/polygon.util.js";
import { getShortestTurn, readRadians } from "../utils/sphere.util.js";
import type { CoordinateType, PolygonType } from "../types/geo.type.js";

/**
 * Gives the area of a polygon on the surface of the earth, in square meters.
 *
 * The edges are great-circle arcs that take the shorter way round, so an edge
 * over more than 180 degrees of longitude needs a corner in between, and a long
 * side along a parallel needs several to follow it. Holes are
 * taken off the outline, and the areas of several polygons are added. Which way
 * round a ring runs does not matter, and it may go round a pole or cross the
 * antimeridian. A ring round a pole means the smaller of the two parts of the
 * earth it cuts off. A ring of fewer than three corners has no area.
 *
 * @throws {RangeError} When a corner is not a coordinate.
 * @example
 * getPolygonArea([{ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 90 }, { latitude: 90, longitude: 0 }]) // 63758235121608.97
 * @see {@link isPointInPolygon} Tests a place against a polygon.
 */
export function getPolygonArea(polygon: PolygonType): number {
    let area = 0;
    for (const [outline = [], ...holes] of readPolygons(
        polygon,
        "getPolygonArea",
    )) {
        let own = getRingArea(outline);
        for (const hole of holes) own -= getRingArea(hole);
        area += Math.max(0, own);
    }

    return area;
}

/** The area one ring cuts off, in square meters. */
function getRingArea(ring: CoordinateType[]): number {
    let excess = 0;
    let turned = 0;
    let previous = ring.at(-1)!;
    for (const corner of ring) {
        const difference = getShortestTurn(
            corner.longitude - previous.longitude,
        );
        const first = Math.tan(readRadians(previous.latitude) / 2);
        const second = Math.tan(readRadians(corner.latitude) / 2);
        // The area between this edge and the equator, with its sign.
        excess +=
            2 *
            Math.atan2(
                Math.tan(readRadians(difference) / 2) * (first + second),
                1 + first * second,
            );
        turned += difference;
        previous = corner;
    }

    let angle = Math.abs(excess);
    // A ring round a pole cuts off the cap, not the band down to the equator.
    if (Math.abs(turned) > 180) angle = Math.abs(2 * Math.PI - angle);

    return angle * earthRadius * earthRadius;
}
