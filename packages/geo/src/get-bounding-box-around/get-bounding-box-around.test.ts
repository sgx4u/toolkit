import { describe, expect, it } from "vitest";
import { getDestinationPoint } from "../get-destination-point/get-destination-point.js";
import { isInBoundingBox } from "../is-in-bounding-box/is-in-bounding-box.js";
import { getBoundingBoxAround } from "./get-bounding-box-around.js";

describe("getBoundingBoxAround", () => {
    it("holds the whole circle, wherever it is", () => {
        for (let turn = 1; turn <= 100; turn += 1) {
            const center = {
                latitude: ((turn * 0.618034) % 1) * 180 - 90,
                longitude: ((turn * 0.414214) % 1) * 360 - 180,
            };
            const radius = turn * 20_000;
            const box = getBoundingBoxAround({ center, radius });
            for (let bearing = 0; bearing < 360; bearing += 5) {
                const coordinate = getDestinationPoint({
                    from: center,
                    bearing,
                    distance: radius * 0.999999,
                });

                expect(isInBoundingBox({ coordinate, box })).toBe(true);
            }
        }
    });

    it("spans every longitude at a pole or for a huge radius", () => {
        const all = { west: -180, east: 180 };

        expect(
            getBoundingBoxAround({
                center: { latitude: 89.9, longitude: 0 },
                radius: 50_000,
            }),
        ).toMatchObject({ north: 90, ...all });
        expect(
            getBoundingBoxAround({
                center: { latitude: 0, longitude: 0 },
                radius: Number.MAX_SAFE_INTEGER,
            }),
        ).toEqual({ south: -90, north: 90, ...all });
    });

    it("refuses a negative radius", () => {
        expect(() =>
            getBoundingBoxAround({
                center: { latitude: 0, longitude: 0 },
                radius: -1,
            }),
        ).toThrow("getBoundingBoxAround: radius");
    });

    it("keeps a radius of 0 on one meridian at -180 and 540", () => {
        for (const longitude of [-180, 540]) {
            expect(
                getBoundingBoxAround({
                    center: { latitude: 0, longitude },
                    radius: 0,
                }),
            ).toEqual({ south: 0, west: -180, north: 0, east: -180 });
        }
    });

    it("reads the radius in the unit given", () => {
        const center = { latitude: 48.8584, longitude: 2.2945 };

        expect(
            getBoundingBoxAround({ center, radius: 2, unit: "kilometer" }),
        ).toEqual(getBoundingBoxAround({ center, radius: 2000 }));
    });
});
