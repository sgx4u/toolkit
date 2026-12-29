import { readPath } from "../utils/assert.util.js";
import type { BoundingBoxType, CoordinateType } from "../types/geo.type.js";

/**
 * Gives the smallest box of latitudes and longitudes that holds every place,
 * as for fitting a map to its markers.
 *
 * Longitudes are taken round the globe, so places on both sides of the
 * antimeridian give a narrow box with `west` greater than `east`, not one that
 * spans the world. The longitude of a pole is ignored when other places are
 * given. An empty list gives `undefined`.
 *
 * @throws {RangeError} When a place is not a coordinate.
 * @example
 * getBoundingBox([{ latitude: -17, longitude: 178 }, { latitude: -14, longitude: -172 }]) // { south: -17, west: 178, north: -14, east: -172 }
 * @see {@link getBoundingBoxAround} Makes the box of a radius.
 * @see {@link getCenter} Gives the middle of the places.
 */
export function getBoundingBox(
    coordinates: readonly CoordinateType[],
): BoundingBoxType | undefined {
    const points = readPath(coordinates, {
        functionName: "getBoundingBox",
        argument: "coordinates",
    });
    if (points.length === 0) return undefined;
    let south = 90;
    let north = -90;
    for (const { latitude } of points) {
        south = Math.min(south, latitude);
        north = Math.max(north, latitude);
    }

    const offPole = points.filter((point) => Math.abs(point.latitude) < 90);
    const [west, east] = getNarrowestSpan(
        (offPole.length > 0 ? offPole : points).map((point) => point.longitude),
    );

    return { south, west, north, east };
}

/** The western and eastern ends of the shortest span that holds all. */
function getNarrowestSpan(longitudes: number[]): [number, number] {
    // 180 and -180 are one meridian.
    const sorted = longitudes
        .map((longitude) => (longitude === 180 ? -180 : longitude))
        .sort((first, second) => first - second);
    // The span leaves out the widest gap. It starts as the one over ±180.
    let west = sorted[0]!;
    let east = sorted.at(-1)!;
    let widest = west + 360 - east;
    for (let index = 1; index < sorted.length; index += 1) {
        const gap = sorted[index]! - sorted[index - 1]!;
        if (gap > widest) {
            widest = gap;
            west = sorted[index]!;
            east = sorted[index - 1]!;
        }
    }

    return [west, east === -180 && west !== -180 ? 180 : east];
}
