import { isPointInPolygon } from "../is-point-in-polygon/is-point-in-polygon.js";
import {
    flattenRing,
    isPolygonList,
    readPolygons,
} from "../utils/polygon.util.js";
import type {
    GeoJsonPolygonType,
    GeoJsonPositionType,
} from "../types/geo-json.type.js";
import type { CoordinateType, PolygonType } from "../types/geo.type.js";

/** A corner with the map it is on: 0 for the first, 1 for the next one east. */
type CornerType = CoordinateType & { map: number };

/**
 * How far round the map's edge the places are: up the eastern side, across the
 * north, down the western side and across the south. Each crossing is 20 long,
 * so that the two ends of a pole differ.
 */
const wayRound = 400;

/**
 * Writes a polygon as a GeoJSON geometry that follows RFC 7946.
 *
 * Positions are `[longitude, latitude]`. Every ring is closed, the outline
 * runs counterclockwise and each hole clockwise, whatever way they were given.
 * A polygon over the antimeridian is cut there, since map libraries read an
 * edge from 179 to -179 as the long way round. When the cut leaves several
 * parts, they come as a `MultiPolygon`, as a list of polygons does. An area that
 * holds a pole reaches it along the antimeridian and can stay one `Polygon`.
 * Each edge takes the shorter way round, so an edge over more than 180 degrees
 * of longitude needs a corner in between. Corners that all lie on one line are
 * not refused, and come out as a ring with no area.
 *
 * @throws {RangeError} When a corner is not a coordinate, there is no ring, or
 * a ring has fewer than three different corners.
 * @example
 * toGeoJsonPolygon([{ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 }, { latitude: 0, longitude: 1 }]) // { type: "Polygon", coordinates: [[[0, 0], [1, 0], [0, 1], [0, 0]]] }
 * @see {@link fromGeoJsonGeometry} Reads a geometry back.
 * @see {@link toGeoJsonFeatureCollection} Writes places with their data.
 */
export function toGeoJsonPolygon(polygon: PolygonType): GeoJsonPolygonType {
    const polygons = readPolygons(polygon, "toGeoJsonPolygon");
    const written = polygons.flatMap((rings) => {
        if (rings.length === 0) throwNoRing();
        for (const ring of rings) assertRing(ring);

        return writePolygon(rings);
    });
    const [first] = written;
    if (!first) throwNoRing();

    return isPolygonList(polygon) || written.length > 1
        ? { type: "MultiPolygon", coordinates: written }
        : { type: "Polygon", coordinates: first };
}

/** Refuses a polygon that has no outline. */
function throwNoRing(): never {
    throw new RangeError(
        "toGeoJsonPolygon: polygon must be at least one ring of corners, received none",
    );
}

/** Refuses a ring too small to have an area. */
function assertRing(ring: CoordinateType[]): void {
    const different = new Set(
        // 180 and -180 are one meridian.
        ring.map(
            ({ latitude, longitude }) =>
                `${longitude === -180 ? 180 : longitude},${latitude}`,
        ),
    );
    if (different.size < 3) {
        throw new RangeError(
            `toGeoJsonPolygon: polygon must be rings of at least 3 different corners, received ${different.size}`,
        );
    }
}

/**
 * Writes one polygon as one or more that stay within -180 to 180.
 *
 * Every ring runs with the area on its left. The parts left of a cut ring are
 * joined along the edge of the map, turning left, which also joins a hole that
 * reaches the edge to the outline and closes a ring round a pole.
 */
function writePolygon(rings: CoordinateType[][]): GeoJsonPositionType[][][] {
    const outlines: GeoJsonPositionType[][] = [];
    const holes: GeoJsonPositionType[][] = [];
    const parts: GeoJsonPositionType[][][] = [];
    const turned = rings.map((ring, index) => turnRing(ring, index === 0));
    const cuts = turned.map((ring) => cutRing(ring));
    // An outline over the whole map runs along its edge. It opens there for a
    // hole that is cut.
    if (cuts.some(({ isCut }) => isCut) && !cuts[0]!.isCut) {
        cuts[0] = cutRing(turned[0]!, true);
    }

    for (const [index, { isCut, lines }] of cuts.entries()) {
        const isOutline = index === 0;
        if (isCut) parts.push(lines);
        else (isOutline ? outlines : holes).push(closeRing(lines[0]!));
    }

    const polygons = [...outlines, ...joinParts(parts.flat())].map(
        (outline) => [outline],
    );
    for (const hole of holes) {
        const owner =
            polygons.length > 1
                ? polygons.find(([outline]) => isHoleInside(hole, outline!))
                : undefined;
        (owner ?? polygons[0]!).push(hole);
    }

    return polygons;
}

/** Turns an outline counterclockwise and a hole clockwise. */
function turnRing(
    ring: CoordinateType[],
    isOutline: boolean,
): CoordinateType[] {
    if (isCounterclockwise(ring) === isOutline) return ring;
    const [first, ...others] = ring;

    return [first!, ...others.reverse()];
}

/**
 * Cuts a ring where it crosses the antimeridian, into lines that each start
 * and end there and may repeat a position. A ring that does not cross it is one
 * line, not cut. With `opensAlongEdge` it is also cut where it runs along the
 * antimeridian.
 */
function cutRing(
    ring: CoordinateType[],
    opensAlongEdge = false,
): {
    isCut: boolean;
    lines: GeoJsonPositionType[][];
} {
    const { corners, pole } = flattenRing(ring);
    const points = ring.map((corner, index): CornerType => ({
        ...corner,
        map: Math.round((corners[index]!.x - corner.longitude) / 360),
    }));
    const laps =
        pole === undefined
            ? 0
            : Math.round((corners.at(-3)!.x - corners[0]!.x) / 360);
    const edges = points.flatMap((start, index) =>
        cutEdge(
            start,
            points[index + 1] ?? { ...points[0]!, map: points[0]!.map + laps },
        ),
    );
    // The edge before the first one is the last, one lap back round a pole.
    let map = (edges.at(-1)?.map ?? 0) - laps;
    const breaks = edges.map((edge, index) => {
        // An edge along the antimeridian is missing between these two.
        const isAfterGap =
            edges.at(index - 1)!.end.latitude !== edge.start.latitude;
        const isBreak = edge.map !== map || (opensAlongEdge && isAfterGap);
        map = edge.map;

        return isBreak;
    });
    const first = breaks.indexOf(true);
    if (first === -1) {
        return {
            isCut: false,
            lines: [
                removeRepeats(points.map((point) => writeCorner(point, map))),
            ],
        };
    }

    const lines: GeoJsonPositionType[][] = [];
    for (let step = 0; step < edges.length; step += 1) {
        const index = (first + step) % edges.length;
        const { start, end, map: at } = edges[index]!;
        if (breaks[index]) lines.push([]);
        lines.at(-1)!.push(writeCorner(start, at), writeCorner(end, at));
    }

    return { isCut: true, lines };
}

/** Repeats the first position at the end, unless it is there. */
function closeRing(ring: GeoJsonPositionType[]): GeoJsonPositionType[] {
    const first = ring[0]!;
    const last = ring.at(-1)!;

    return first[0] === last[0] && first[1] === last[1]
        ? ring
        : [...ring, [first[0], first[1]]];
}

/** Joins cut lines into closed rings along the edge of the map. */
function joinParts(parts: GeoJsonPositionType[][]): GeoJsonPositionType[][] {
    const left = new Set(parts);
    const rings: GeoJsonPositionType[][] = [];
    for (const first of left) {
        const pieces: GeoJsonPositionType[][] = [];
        let line = first;
        do {
            left.delete(line);
            pieces.push(line);
            const from = getPlaceOnEdge(line.at(-1)!);
            let way = Infinity;
            for (const next of [first, ...left]) {
                const ahead =
                    (getPlaceOnEdge(next[0]!) - from + wayRound) % wayRound;
                if (ahead < way) {
                    way = ahead;
                    line = next;
                }
            }

            pieces.push(getCorners(from, from + way));
        } while (line !== first);

        rings.push(closeRing(removeRepeats(pieces.flat())));
    }

    return rings;
}

/**
 * Tells whether a hole that is not cut lies in one part of a cut outline. The
 * parts meet only on the antimeridian, so one corner off it tells.
 */
function isHoleInside(
    hole: GeoJsonPositionType[],
    outline: GeoJsonPositionType[],
): boolean {
    const corner =
        hole.find(([longitude]) => Math.abs(longitude) !== 180) ?? hole[0]!;

    return isPointInPolygon({
        coordinate: readPosition(corner),
        polygon: outline.map(readPosition),
    });
}

/** Tells the way a ring runs from the sign of its flat area. */
function isCounterclockwise(ring: CoordinateType[]): boolean {
    const { corners } = flattenRing(ring);
    const origin = corners[0]!;
    let doubled = 0;
    let previous = corners.at(-1)!;
    for (const corner of corners) {
        doubled +=
            (previous.x - origin.x) * (corner.y - origin.y) -
            (corner.x - origin.x) * (previous.y - origin.y);
        previous = corner;
    }

    return doubled > 0;
}

/**
 * The parts of an edge on each map. An edge along the antimeridian is on no
 * map, so it gives none: it is drawn again when the lines are joined.
 */
function cutEdge(
    start: CornerType,
    end: CornerType,
): { start: CornerType; end: CornerType; map: number }[] {
    const isStartOn = Math.abs(start.longitude) === 180;
    if (isStartOn && Math.abs(end.longitude) === 180) return [];
    if (isStartOn) return [{ start, end, map: end.map }];
    if (Math.abs(end.longitude) === 180 || start.map === end.map) {
        return [{ start, end, map: start.map }];
    }

    const longitude = end.map > start.map ? 180 : -180;
    const width = end.longitude - start.longitude + 2 * longitude;
    const crossing = {
        latitude:
            start.latitude +
            ((longitude - start.longitude) / width) *
                (end.latitude - start.latitude),
        longitude,
        map: start.map,
    };

    return [
        { start, end: crossing, map: start.map },
        { start: crossing, end, map: end.map },
    ];
}

/** Writes a corner, on the antimeridian with the sign its map gives it. */
function writeCorner(
    { latitude, longitude, map }: CornerType,
    at: number,
): GeoJsonPositionType {
    return Math.abs(longitude) === 180
        ? [longitude + 360 * (map - at), latitude]
        : [longitude, latitude];
}

/** Leaves out a position that repeats the one before it. */
function removeRepeats(line: GeoJsonPositionType[]): GeoJsonPositionType[] {
    return line.filter(
        ([longitude, latitude], index) =>
            longitude !== line[index - 1]?.[0] ||
            latitude !== line[index - 1]?.[1],
    );
}

/** Where on the edge of the map a position is, from -90 up to 310. */
function getPlaceOnEdge([longitude, latitude]: GeoJsonPositionType): number {
    return longitude === 180 ? latitude : 200 - latitude;
}

/** The corners of the map between two places on its edge. */
function getCorners(from: number, to: number): GeoJsonPositionType[] {
    const corners: GeoJsonPositionType[] = [];
    for (let middle = 100; middle < to; middle += wayRound / 2) {
        if (middle < from) continue;
        const side = middle % wayRound === 100 ? 1 : -1;
        corners.push([180 * side, 90 * side], [-180 * side, 90 * side]);
    }

    return corners;
}

/** Reads a position back as a coordinate. */
function readPosition([
    longitude,
    latitude,
]: GeoJsonPositionType): CoordinateType {
    return { latitude, longitude };
}
