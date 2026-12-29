import { readCoordinate } from "../utils/assert.util.js";
import { flattenRing, readPolygons } from "../utils/polygon.util.js";
import type { CoordinateType } from "../types/geo.type.js";
import type { IsPointInPolygonArgumentsType } from "./is-point-in-polygon.type.js";

/** How close to an edge, in degrees, still counts as on it: about 0.1 mm. */
const edgeTolerance = 1e-9;

/** Where a place lies against one ring. */
type PlaceType = "inside" | "edge" | "outside";

/**
 * Tells whether a place is inside a polygon, such as a delivery zone.
 *
 * A place on an edge or a corner is inside, on the edge of a hole too. Edges
 * are straight lines in latitude and longitude, as in GeoJSON. Unlike there,
 * each takes the shorter way round, so a polygon may cross the antimeridian,
 * and an edge over more than 180 degrees of longitude needs a corner in
 * between. A ring that goes all the way round holds the north pole
 * when the mean latitude of its corners is 0 or more, and the south pole
 * otherwise.
 *
 * @throws {RangeError} When the place or a corner is not a coordinate.
 * @example
 * isPointInPolygon({ coordinate: { latitude: 5, longitude: 5 }, polygon: [{ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 10 }, { latitude: 10, longitude: 0 }] }) // true
 * @see {@link fromGeoJsonGeometry} Reads a polygon from GeoJSON.
 * @see {@link isInBoundingBox} Tests a box.
 */
export function isPointInPolygon({
    coordinate,
    polygon,
}: IsPointInPolygonArgumentsType): boolean {
    const functionName = "isPointInPolygon";
    const point = readCoordinate(coordinate, {
        functionName,
        argument: "coordinate",
    });

    return readPolygons(polygon, functionName).some(
        ([outline = [], ...holes]) => {
            const place = locate(point, outline);
            if (place !== "inside") return place === "edge";

            return holes.every((hole) => locate(point, hole) !== "inside");
        },
    );
}

/** Places a point against a ring by counting the edges east of it. */
function locate(point: CoordinateType, ring: CoordinateType[]): PlaceType {
    const { corners, pole } = flattenRing(ring);
    if (corners.length === 0) return "outside";
    if (Math.abs(point.latitude) === 90) {
        if (pole === point.latitude) return "inside";

        return corners.some((corner) => corner.y === point.latitude)
            ? "edge"
            : "outside";
    }

    // The corners that close a ring round a pole bound nothing.
    const edges = pole === undefined ? corners : corners.slice(0, -2);
    let lowest = Infinity;
    let highest = -Infinity;
    for (const { x } of edges) {
        lowest = Math.min(lowest, x);
        highest = Math.max(highest, x);
    }

    const y = point.latitude;
    // The corners run on past ±180, so the point is tried a turn either way.
    const firstTurn = Math.ceil(
        (lowest - point.longitude - edgeTolerance) / 360,
    );
    let isInside = false;
    for (
        let turn = firstTurn;
        point.longitude + 360 * turn <= highest + edgeTolerance;
        turn += 1
    ) {
        const x = point.longitude + 360 * turn;
        // A ring round a pole is an open line, so no edge leads to its start.
        let start = pole === undefined ? edges.at(-1)! : edges[0]!;
        for (const end of edges) {
            if (isOnEdge({ x, y }, start, end)) return "edge";
            if (isCrossed({ x, y }, { start, end, pole })) {
                isInside = !isInside;
            }

            start = end;
        }

        if (pole === undefined && isInside) return "inside";
    }

    // On the way to the pole, an even count of edges leaves the place inside.
    return pole === undefined || isInside ? "outside" : "inside";
}

/** Tells whether a point is on the straight line between two corners. */
function isOnEdge(
    { x, y }: { x: number; y: number },
    start: { x: number; y: number },
    end: { x: number; y: number },
): boolean {
    const width = end.x - start.x;
    const height = end.y - start.y;
    const lengthSquared = width * width + height * height;
    const share =
        lengthSquared === 0
            ? 0
            : Math.min(
                  1,
                  Math.max(
                      0,
                      ((x - start.x) * width + (y - start.y) * height) /
                          lengthSquared,
                  ),
              );
    const across = x - start.x - share * width;
    const up = y - start.y - share * height;

    return across * across + up * up <= edgeTolerance * edgeTolerance;
}

/**
 * Tells whether an edge is crossed on the way out of a point: going east, or
 * going to the pole when the ring goes round one.
 */
function isCrossed(
    { x, y }: { x: number; y: number },
    {
        start,
        end,
        pole,
    }: {
        start: { x: number; y: number };
        end: { x: number; y: number };
        pole: number | undefined;
    },
): boolean {
    if (pole === undefined) {
        if (start.y > y === end.y > y) return false;

        return (
            x <
            start.x + ((y - start.y) * (end.x - start.x)) / (end.y - start.y)
        );
    }
    if (start.x > x === end.x > x) return false;
    const crossing =
        start.y + ((x - start.x) * (end.y - start.y)) / (end.x - start.x);

    return pole > 0 ? crossing > y : crossing < y;
}
