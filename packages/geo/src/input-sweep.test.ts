import { describe, expect, it } from "vitest";
import * as geoPackage from "./index.js";

/**
 * The input sweep: every export is called with one ordinary argument and with
 * awkward values its types allow in each field, however deep. A call may
 * return, or throw a `RangeError` that names the function. Every argument is
 * frozen, so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** Gives an item that is its own coordinate. */
const sameCoordinate = <Item>(item: Item): Item => item;

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    isValidCoordinate: { latitude: 10, longitude: 20 },
    parseCoordinate: "48.8584, 2.2945",
    formatCoordinate: {
        coordinate: { latitude: 10, longitude: 20 },
        format: "degreesMinutesSeconds",
        precision: 2,
    },
    getDistance: {
        from: { latitude: 10, longitude: 20 },
        to: { latitude: 11, longitude: 21 },
        accurate: true,
    },
    getBearing: {
        from: { latitude: 10, longitude: 20 },
        to: { latitude: 11, longitude: 21 },
    },
    getCompassDirection: { bearing: 10, points: 8 },
    getDestinationPoint: {
        from: { latitude: 10, longitude: 20 },
        bearing: 10,
        distance: 5,
    },
    getMidpoint: {
        from: { latitude: 10, longitude: 20 },
        to: { latitude: 11, longitude: 21 },
    },
    getIntermediatePoint: {
        from: { latitude: 10, longitude: 20 },
        to: { latitude: 11, longitude: 21 },
        fraction: 0.5,
    },
    getPathLength: {
        path: [
            { latitude: 10, longitude: 20 },
            { latitude: 11, longitude: 21 },
            { latitude: 12, longitude: 20 },
        ],
    },
    getPointAlongPath: {
        path: [
            { latitude: 10, longitude: 20 },
            { latitude: 11, longitude: 21 },
            { latitude: 12, longitude: 20 },
        ],
        distance: 5,
    },
    getNearestPointOnPath: {
        coordinate: { latitude: 10, longitude: 20 },
        path: [
            { latitude: 10, longitude: 20 },
            { latitude: 11, longitude: 21 },
            { latitude: 12, longitude: 20 },
        ],
    },
    simplifyPath: {
        path: [
            { latitude: 10, longitude: 20 },
            { latitude: 11, longitude: 21 },
            { latitude: 12, longitude: 20 },
        ],
        tolerance: 1,
    },
    getBoundingBox: [
        { latitude: 10, longitude: 20 },
        { latitude: 11, longitude: 21 },
        { latitude: 12, longitude: 20 },
    ],
    getBoundingBoxAround: {
        center: { latitude: 10, longitude: 20 },
        radius: 100,
    },
    isInBoundingBox: {
        coordinate: { latitude: 10, longitude: 20 },
        box: { south: 0, west: 0, north: 1, east: 1 },
    },
    expandBoundingBox: {
        box: { south: 0, west: 0, north: 1, east: 1 },
        distance: 100,
    },
    doBoundingBoxesIntersect: {
        first: { south: 0, west: 0, north: 1, east: 1 },
        second: { south: 0, west: 0, north: 1, east: 1 },
    },
    getCenter: [
        { latitude: 10, longitude: 20 },
        { latitude: 11, longitude: 21 },
        { latitude: 12, longitude: 20 },
    ],
    getPolygonArea: [
        { latitude: 10, longitude: 20 },
        { latitude: 11, longitude: 21 },
        { latitude: 12, longitude: 20 },
    ],
    isPointInPolygon: {
        coordinate: { latitude: 10, longitude: 20 },
        polygon: [
            { latitude: 10, longitude: 20 },
            { latitude: 11, longitude: 21 },
            { latitude: 12, longitude: 20 },
        ],
    },
    findNearest: {
        items: [
            { latitude: 10, longitude: 20 },
            { latitude: 11, longitude: 21 },
            { latitude: 12, longitude: 20 },
        ],
        getCoordinate: sameCoordinate,
        coordinate: { latitude: 10, longitude: 20 },
    },
    sortByDistance: {
        items: [
            { latitude: 10, longitude: 20 },
            { latitude: 11, longitude: 21 },
            { latitude: 12, longitude: 20 },
        ],
        getCoordinate: sameCoordinate,
        coordinate: { latitude: 10, longitude: 20 },
        maximumDistance: 1000,
    },
    clusterCoordinates: {
        items: [
            { latitude: 10, longitude: 20 },
            { latitude: 11, longitude: 21 },
            { latitude: 12, longitude: 20 },
        ],
        getCoordinate: sameCoordinate,
        zoom: 3,
        cellSize: 60,
    },
    encodeGeohash: { coordinate: { latitude: 10, longitude: 20 }, length: 9 },
    decodeGeohash: "ezs42",
    getGeohashNeighbors: "ezs42",
    getGeohashRanges: { center: { latitude: 10, longitude: 20 }, radius: 100 },
    encodePolyline: {
        path: [
            { latitude: 10, longitude: 20 },
            { latitude: 11, longitude: 21 },
            { latitude: 12, longitude: 20 },
        ],
        precision: 5,
    },
    decodePolyline: { polyline: "_p~iF~ps|U", precision: 5 },
    toGeoJsonPolygon: [
        { latitude: 10, longitude: 20 },
        { latitude: 11, longitude: 21 },
        { latitude: 12, longitude: 20 },
    ],
    toGeoJsonFeatureCollection: {
        items: [
            { latitude: 10, longitude: 20 },
            { latitude: 11, longitude: 21 },
            { latitude: 12, longitude: 20 },
        ],
        getCoordinate: sameCoordinate,
    },
    fromGeoJsonGeometry: { type: "Point", coordinates: [1, 2] },
    coordinateToTile: { coordinate: { latitude: 10, longitude: 20 }, zoom: 3 },
    tileToBoundingBox: { x: 1, y: 1, zoom: 3 },
    createMapLink: {
        provider: "apple",
        coordinate: { latitude: 10, longitude: 20 },
        label: "x",
        mode: "show",
    },
};

const awkwardNumbers = [
    0,
    -1,
    1.5,
    90,
    -90,
    180,
    -180,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
    Number.MAX_VALUE,
    Number.MIN_VALUE,
];
const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "__proto__",
    "z".repeat(10_000),
];

const functionNames = Object.entries(geoPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s returns or refuses clearly", (name) => {
        const call = (
            geoPackage as unknown as Record<
                string,
                (argument: unknown) => unknown
            >
        )[name]!;
        const ordinary = ordinaryArguments[name];

        for (const argument of [ordinary, ...listVariants(ordinary)]) {
            try {
                call(freezeDeep(argument));
            } catch (error) {
                expect(error).toBeInstanceOf(RangeError);
                expect((error as Error).message).toMatch(`${name}: `);
            }
        }
    });
});

/** Lists `value` with one number, text or list swapped for an awkward one. */
function listVariants(value: unknown): unknown[] {
    if (typeof value === "number") return awkwardNumbers;
    if (typeof value === "string") return awkwardTexts;
    if (Array.isArray(value)) {
        const [first] = value as unknown[];

        return [
            [],
            [first],
            [first, first, first],
            ...listVariants(first).map((variant) => [
                variant,
                ...value.slice(1),
            ]),
        ];
    }
    if (typeof value !== "object" || value === null) return [];

    return Object.entries(value).flatMap(([field, nested]) =>
        // A unit, a mode and a provider are fixed words of the types.
        ["unit", "from", "to", "format", "mode", "provider", "type"].includes(
            field,
        ) && typeof nested === "string"
            ? []
            : listVariants(nested).map((variant) => ({
                  ...value,
                  [field]: variant,
              })),
    );
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);

    return Object.freeze(value);
}
