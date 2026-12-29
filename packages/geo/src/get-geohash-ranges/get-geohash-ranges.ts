import { assertLength, readCoordinate } from "../utils/assert.util.js";
import {
    getBoxWidth,
    growBox,
    reachesAntimeridian,
} from "../utils/box.util.js";
import {
    getGridSize,
    longestGeohash,
    readCellIndex,
    writeCell,
} from "../utils/geohash.util.js";
import { toMeters } from "../utils/unit.util.js";
import type { BoundingBoxType } from "../types/geo.type.js";
import type {
    GeohashRangeType,
    GetGeohashRangesArgumentsType,
} from "./get-geohash-ranges.type.js";

/** The longest geohash a range uses, the default of `encodeGeohash`. */
const longestRange = 9;

/** The most cells one search is covered with. */
const mostCells = 16;

/**
 * Gives the ranges of geohash text to query so that a circle is covered, for a
 * "near me" search in a database that only has a sorted index.
 *
 * Run one query per range for `start <= geohash <= end` and join the results.
 * Store geohashes of 9 characters or more, as {@link encodeGeohash} writes by
 * default. The ranges cover more than the circle, so keep only the results
 * within the radius. Cells that follow each other are joined into one range.
 * A circle over the antimeridian or round a pole is covered too. Within a few
 * kilometers of a pole the ranges cover a large part of the polar region.
 *
 * A byte-order collation is safest for the column: `C` in PostgreSQL, a `_bin`
 * collation in MySQL, the default in MongoDB and SQLite. The ranges also work
 * under common language-aware collations, such as the Unicode default, English,
 * French and German. They miss places where a language reorders or pairs
 * letters, such as Estonian, Lithuanian, Czech or Hungarian, and where digits
 * are compared as numbers.
 *
 * @throws {RangeError} When the centre is not a coordinate or `radius` is not
 * a finite number of 0 or more.
 * @example
 * getGeohashRanges({ center: { latitude: 48.8584, longitude: 2.2945 }, radius: 1, unit: "kilometer" }) // [{ start: "u09tg", end: "u09tgzzzzzzzzzzzzzzz" }, { start: "u09tu", end: "u09tuzzzzzzzzzzzzzzz" }, { start: "u09w5", end: "u09w5zzzzzzzzzzzzzzz" }, { start: "u09wh", end: "u09whzzzzzzzzzzzzzzz" }]
 * @see {@link sortByDistance} Keeps the results within the radius.
 * @see {@link getBoundingBoxAround} Gives the box of the same circle.
 */
export function getGeohashRanges({
    center,
    radius,
    unit = "meter",
}: GetGeohashRangesArgumentsType): GeohashRangeType[] {
    const functionName = "getGeohashRanges";
    const { latitude, longitude } = readCoordinate(center, {
        functionName,
        argument: "center",
    });
    assertLength(radius, { functionName, argument: "radius" });
    const box = growBox(
        { south: latitude, west: longitude, north: latitude, east: longitude },
        toMeters(radius, unit),
    );

    return joinCells(coverBox(box));
}

/** The geohashes of the smallest cells of which few enough hold the box. */
function coverBox(box: BoundingBoxType): string[] {
    for (let length = longestRange; ; length -= 1) {
        const { columns, rows } = getGridSize(length);
        const left = Math.floor(((box.west + 180) / 360) * columns);
        const right = Math.floor(
            ((box.west + getBoxWidth(box) + 180) / 360) * columns,
        );
        // The north pole belongs to the last row.
        const bottom = Math.min(
            rows - 1,
            Math.floor(((box.south + 90) / 180) * rows),
        );
        const top = Math.min(
            rows - 1,
            Math.floor(((box.north + 90) / 180) * rows),
        );
        const width = right - left + 1;
        const height = top - bottom + 1;
        if (width * height > mostCells && length > 1) continue;
        const across = new Set(
            Array.from({ length: width }, (_, step) => (left + step) % columns),
        );
        // A place on the antimeridian is written on either side of it.
        if (reachesAntimeridian(box)) across.add(0).add(columns - 1);

        return [...across].flatMap((x) =>
            Array.from({ length: height }, (_, step) =>
                writeCell({ x, y: bottom + step, length }),
            ),
        );
    }
}

/** Sorts the cells and joins those that follow each other into one range. */
function joinCells(cells: string[]): GeohashRangeType[] {
    const ranges: GeohashRangeType[] = [];
    let previous = Number.NaN;
    for (const cell of cells.sort()) {
        const index = readCellIndex(cell);
        const range = ranges.at(-1);
        // Padded with the last digit, not a mark that some collations move.
        const end = cell.padEnd(longestGeohash, "z");
        if (range && index === previous + 1) range.end = end;
        else ranges.push({ start: cell, end });

        previous = index;
    }

    return ranges;
}
