import { earthRadius } from "../constants/earth.constants.js";
import type { BoundingBoxType } from "../types/geo.type.js";
import { readDegrees, readRadians } from "./sphere.util.js";
import { wrapLongitude } from "./assert.util.js";

/** How many degrees of longitude a box spans, from 0 to 360. */
export function getBoxWidth({ west, east }: BoundingBoxType): number {
    return east >= west ? east - west : east - west + 360;
}

/** Tells whether a box has a place on the meridian of 180 and -180. */
export function reachesAntimeridian({ west, east }: BoundingBoxType): boolean {
    return west > east || Math.abs(west) === 180 || Math.abs(east) === 180;
}

/**
 * Builds the box that holds every place within a distance of a checked box: the
 * latitudes grow by the distance, and the longitudes by the most a circle of
 * that radius reaches at the latitude of the box farthest from the equator.
 */
export function growBox(box: BoundingBoxType, meters: number): BoundingBoxType {
    const angle = Math.min(Math.PI, meters / earthRadius);
    const degrees = readDegrees(angle);
    const south = box.south - degrees;
    const north = box.north + degrees;
    const everywhere = {
        south: Math.max(-90, south),
        west: -180,
        north: Math.min(90, north),
        east: 180,
    };
    if (south <= -90 || north >= 90) return everywhere;
    const widestLatitude = Math.max(Math.abs(box.south), Math.abs(box.north));
    const ratio = Math.sin(angle) / Math.cos(readRadians(widestLatitude));
    const reach = readDegrees(Math.asin(Math.min(1, ratio)));
    if (getBoxWidth(box) + 2 * reach >= 360) return everywhere;

    return {
        south,
        west: wrapLongitude(box.west - reach),
        north,
        east: wrapLongitude(box.east + reach),
    };
}
