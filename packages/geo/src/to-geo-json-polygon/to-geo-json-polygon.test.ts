import { describe, expect, it } from "vitest";
import { fromGeoJsonGeometry } from "../from-geo-json-geometry/from-geo-json-geometry.js";
import { isPointInPolygon } from "../is-point-in-polygon/is-point-in-polygon.js";
import { toGeoJsonPolygon } from "./to-geo-json-polygon.js";

const at = (latitude: number, longitude: number) => ({ latitude, longitude });
const clockwise = [at(0, 0), at(4, 0), at(4, 4), at(0, 4)];
const hole = [at(1, 1), at(1, 2), at(2, 2), at(2, 1)];

describe("toGeoJsonPolygon", () => {
    it("closes the rings and turns them as RFC 7946 asks", () => {
        expect(toGeoJsonPolygon([clockwise, hole])).toEqual({
            type: "Polygon",
            coordinates: [
                [
                    [0, 0],
                    [4, 0],
                    [4, 4],
                    [0, 4],
                    [0, 0],
                ],
                [
                    [1, 1],
                    [1, 2],
                    [2, 2],
                    [2, 1],
                    [1, 1],
                ],
            ],
        });
        expect(clockwise).toHaveLength(4);
    });

    it("leaves a closed ring closed once", () => {
        const open = toGeoJsonPolygon(clockwise);

        expect(open.coordinates[0]).toHaveLength(5);
        expect(toGeoJsonPolygon([...clockwise, clockwise[0]!])).toEqual(open);
    });

    it("cuts a polygon at the antimeridian, whichever way it runs", () => {
        const ring = [at(0, 170), at(0, -170), at(10, -170), at(10, 170)];
        const cut = {
            type: "MultiPolygon",
            coordinates: [
                [
                    [
                        [-180, 0],
                        [-170, 0],
                        [-170, 10],
                        [-180, 10],
                        [-180, 0],
                    ],
                ],
                [
                    [
                        [180, 10],
                        [170, 10],
                        [170, 0],
                        [180, 0],
                        [180, 10],
                    ],
                ],
            ],
        };

        expect(toGeoJsonPolygon(ring)).toEqual(cut);
        expect(toGeoJsonPolygon([...ring, ring[0]!])).toEqual(cut);
        expect(toGeoJsonPolygon([...ring].reverse()).coordinates).toHaveLength(
            2,
        );
        expect(
            toGeoJsonPolygon([[ring], [clockwise]]).coordinates,
        ).toHaveLength(3);
    });

    it("does not cut a polygon that only touches the antimeridian", () => {
        const ring = [at(0, 170), at(0, -180), at(10, -180), at(10, 170)];

        expect(toGeoJsonPolygon(ring)).toEqual({
            type: "Polygon",
            coordinates: [
                [
                    [170, 0],
                    [180, 0],
                    [180, 10],
                    [170, 10],
                    [170, 0],
                ],
            ],
        });
    });

    it("cuts at a side that runs along the antimeridian", () => {
        const ring = [
            at(0, 170),
            at(0, 180),
            at(5, 180),
            at(5, -170),
            at(10, -170),
            at(10, 170),
        ];

        expect(toGeoJsonPolygon(ring).coordinates).toEqual([
            [
                [
                    [-180, 5],
                    [-170, 5],
                    [-170, 10],
                    [-180, 10],
                    [-180, 5],
                ],
            ],
            [
                [
                    [180, 10],
                    [170, 10],
                    [170, 0],
                    [180, 0],
                    [180, 10],
                ],
            ],
        ]);
    });

    it("joins a hole over the antimeridian and keeps one beside it", () => {
        const square = (west: number, south: number, size: number) => [
            at(south, west),
            at(south, west + size),
            at(south + size, west + size),
            at(south + size, west),
        ];
        const outline = square(160, 0, 40);
        const { coordinates } = toGeoJsonPolygon([
            outline,
            square(175, 10, 10),
            square(-175, 25, 5),
        ]);

        expect(coordinates.map((rings) => rings.length)).toEqual([2, 1]);
        expect(coordinates[0]![0]).toHaveLength(9);
    });

    it("draws an area round a pole up to the pole", () => {
        expect(
            toGeoJsonPolygon([at(80, 0), at(80, -120), at(80, 120)]),
        ).toEqual({
            type: "Polygon",
            coordinates: [
                [
                    [-180, 80],
                    [-120, 80],
                    [0, 80],
                    [120, 80],
                    [180, 80],
                    [180, 90],
                    [-180, 90],
                    [-180, 80],
                ],
            ],
        });
        expect(
            toGeoJsonPolygon([at(-80, 180), at(-80, 60), at(-80, -60)])
                .coordinates[0],
        ).toContainEqual([-180, -90]);
    });

    it("draws a band round a pole without the pole", () => {
        const cap = (latitude: number) =>
            [0, 120, -120].map((longitude) => at(latitude, longitude));
        const { type, coordinates } = toGeoJsonPolygon([cap(60), cap(80)]);

        expect(type).toBe("Polygon");
        expect(coordinates).toHaveLength(1);
        expect(coordinates[0]).not.toContainEqual([180, 90]);
    });

    it("writes a box over the whole map from corners in between", () => {
        const ring = [
            at(-60, -180),
            at(-60, 0),
            at(-60, 180),
            at(60, 180),
            at(60, 0),
            at(60, -180),
        ];

        expect(toGeoJsonPolygon(ring)).toEqual({
            type: "Polygon",
            coordinates: [
                [
                    [-180, -60],
                    [0, -60],
                    [180, -60],
                    [180, 60],
                    [0, 60],
                    [-180, 60],
                    [-180, -60],
                ],
            ],
        });
    });

    it("cuts a hole over the antimeridian out of a box over the whole map", () => {
        const world = [
            at(-85, -180),
            at(-85, 0),
            at(-85, 180),
            at(85, 180),
            at(85, 0),
            at(85, -180),
        ];
        const over = [at(0, 175), at(0, -175), at(10, -175), at(10, 175)];
        const cut = {
            type: "Polygon",
            coordinates: [
                [
                    [-180, -85],
                    [0, -85],
                    [180, -85],
                    [180, 0],
                    [175, 0],
                    [175, 10],
                    [180, 10],
                    [180, 85],
                    [0, 85],
                    [-180, 85],
                    [-180, 10],
                    [-175, 10],
                    [-175, 0],
                    [-180, 0],
                    [-180, -85],
                ],
            ],
        };

        expect(toGeoJsonPolygon([world, over])).toEqual(cut);
        expect(toGeoJsonPolygon([world, over, hole]).coordinates).toHaveLength(
            2,
        );
    });

    it("counts 180 and -180 as one corner", () => {
        expect(() =>
            toGeoJsonPolygon([at(0, 180), at(0, -180), at(5, 170)]),
        ).toThrow("at least 3 different corners, received 2");
    });

    it("cuts a ring of 300,000 corners", () => {
        const ring = Array.from({ length: 300_000 }, (_, index) => {
            const angle = (index * 2 * Math.PI) / 300_000;

            return at(10 * Math.sin(angle), 180 + 10 * Math.cos(angle));
        });

        expect(toGeoJsonPolygon(ring).coordinates).toHaveLength(2);
    });

    it("puts a detailed hole beside the antimeridian in the right part", () => {
        const circle = (longitude: number, size: number, count: number) =>
            Array.from({ length: count }, (_, index) => {
                const angle = (index * 2 * Math.PI) / count;

                return at(
                    size * Math.sin(angle),
                    longitude + size * Math.cos(angle),
                );
            });
        const { coordinates } = toGeoJsonPolygon([
            circle(180, 30, 10_000),
            circle(-170, 5, 10_000),
            // This one touches the antimeridian from the west.
            [at(10, 180), at(12, 175), at(8, 175)],
        ]);

        expect(coordinates.map((rings) => rings.length)).toEqual([2, 2]);
    });

    it("holds the same places when read as a flat map", () => {
        // A flat map knows no shorter way round: x runs from -180 to 180.
        const holds = (
            [x, y]: [number, number],
            polygons: number[][][][],
        ): boolean =>
            polygons.some(
                (rings) =>
                    rings.filter((ring) =>
                        ring.slice(1).reduce((isIn, [endX, endY], index) => {
                            const [startX, startY] = ring[index]!;
                            if (startY! > y === endY! > y) return isIn;
                            const crossing =
                                startX! +
                                ((y - startY!) * (endX! - startX!)) /
                                    (endY! - startY!);

                            return x < crossing ? !isIn : isIn;
                        }, false),
                    ).length === 1,
            );
        const share = (turn: number): number => (turn * 0.618034) % 1;
        for (let turn = 1; turn <= 300; turn += 1) {
            const middle = turn % 3 === 0 ? 180 : share(turn) * 360 - 180;
            const star = (size: number) =>
                Array.from({ length: 9 }, (_, index) => {
                    const angle = (index * 2 * Math.PI) / 9;
                    const reach =
                        size * (0.4 + 0.6 * share(turn * 9 + index + size));

                    return at(
                        reach * Math.sin(angle),
                        middle + reach * Math.cos(angle),
                    );
                });
            const polygon = [star(70), star(20)];
            const written = toGeoJsonPolygon(polygon);
            const pieces =
                written.type === "Polygon"
                    ? [written.coordinates]
                    : written.coordinates;
            for (let step = 1; step <= 40; step += 1) {
                const latitude = share(step * 7 + turn) * 140 - 70;
                const longitude = share(step * 13 + turn * 5) * 360 - 180;

                expect(holds([longitude, latitude], pieces)).toBe(
                    isPointInPolygon({
                        coordinate: at(latitude, longitude),
                        polygon,
                    }),
                );
            }
        }
    });

    it("writes several polygons and reads back", () => {
        const written = toGeoJsonPolygon([[clockwise], [hole]]);

        expect(written.type).toBe("MultiPolygon");
        expect(fromGeoJsonGeometry(written)!.type).toBe("MultiPolygon");
        expect(toGeoJsonPolygon(clockwise).type).toBe("Polygon");
    });

    it.each([[[]], [[[]]], [[[[]]]], [[at(0, 0), at(1, 1), at(0, 0)]]])(
        "refuses %o",
        (polygon) => {
            expect(() => toGeoJsonPolygon(polygon)).toThrow(
                "toGeoJsonPolygon: polygon must be",
            );
        },
    );

    it.each([[[[], [clockwise]]], [[[], []]]])(
        "says that a ring is missing in %j",
        (polygon) => {
            expect(() => toGeoJsonPolygon(polygon)).toThrow(
                "at least one ring of corners",
            );
        },
    );
});
