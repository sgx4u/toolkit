import type { CoordinateType, PolygonType } from "../types/geo.type.js";
import { readPath } from "./assert.util.js";

/**
 * A ring laid flat, with `x` as longitude and `y` as latitude. A ring round a
 * pole ends in three corners that close it: its first corner one turn on, then
 * the pole under that and under the first corner.
 */
export type FlatRingType = {
    /** Corners whose longitudes run on past ±180 instead of jumping. */
    corners: { x: number; y: number }[];
    /** 90 or -90 when the ring goes round that pole. */
    pole: number | undefined;
};

/**
 * Reads any of the polygon shapes as a list of polygons, each a list of rings,
 * with every corner checked. Empty entries do not decide the shape.
 *
 * @throws {RangeError} When a corner is not a coordinate.
 */
export function readPolygons(
    polygon: PolygonType,
    functionName: string,
): CoordinateType[][][] {
    const argument = "polygon";
    const first = findFilled(polygon);
    if (first === undefined) return [];
    if (!Array.isArray(first)) {
        return [
            [
                readPath(polygon as readonly CoordinateType[], {
                    functionName,
                    argument,
                }),
            ],
        ];
    }

    const readRings = (
        rings: readonly (readonly CoordinateType[])[],
        name: string,
    ): CoordinateType[][] =>
        rings.map((ring, index) =>
            readPath(ring, { functionName, argument: `${name}[${index}]` }),
        );

    return isPolygonList(polygon)
        ? polygon.map((rings, index) =>
              readRings(rings, `${argument}[${index}]`),
          )
        : [
              readRings(
                  polygon as readonly (readonly CoordinateType[])[],
                  argument,
              ),
          ];
}

/**
 * Tells whether a shape is a list of polygons, read from its first entry that
 * is not empty.
 *
 * @example
 * isPolygonList([[], [[{ latitude: 0, longitude: 0 }]]]) // true
 */
export function isPolygonList(
    polygon: PolygonType,
): polygon is readonly (readonly (readonly CoordinateType[])[])[] {
    const first = findFilled(polygon);

    return Array.isArray(first) && Array.isArray(first[0]);
}

/** The first corner, ring or polygon of a shape that is not an empty list. */
function findFilled(polygon: PolygonType): PolygonType[number] | undefined {
    return polygon.find((entry) => !Array.isArray(entry) || entry.length > 0);
}

/**
 * Lays a ring flat, taking the shorter way round for each edge. A ring round a
 * pole gets two extra corners at that pole, the one the mean latitude of its
 * corners leans to, so that it closes.
 */
export function flattenRing(ring: CoordinateType[]): FlatRingType {
    const corners: { x: number; y: number }[] = [];
    let turns = 0;
    let previous = ring[0]?.longitude ?? 0;
    let latitudeSum = 0;
    for (const { latitude, longitude } of ring) {
        turns += countTurns(previous, longitude);
        previous = longitude;
        latitudeSum += latitude;
        corners.push({ x: longitude + 360 * turns, y: latitude });
    }

    const [start] = corners;
    if (!start) return { corners, pole: undefined };
    turns += countTurns(previous, start.x);
    if (turns === 0) return { corners, pole: undefined };
    const end = start.x + 360 * turns;
    // A ring may repeat its first corner, on the antimeridian with either sign.
    // It counts once for the pole.
    const first = ring[0]!;
    const isClosed =
        (previous - first.longitude) % 360 === 0 &&
        ring.at(-1)!.latitude === first.latitude;
    const sum = isClosed ? latitudeSum - first.latitude : latitudeSum;
    const pole = sum >= 0 ? 90 : -90;
    corners.push({ x: end, y: start.y });
    corners.push({ x: end, y: pole }, { x: start.x, y: pole });

    return { corners, pole };
}

/** Whole turns to add to the second longitude for the shorter way to it. */
function countTurns(from: number, to: number): number {
    if (to - from > 180) return -1;

    return to - from < -180 ? 1 : 0;
}
