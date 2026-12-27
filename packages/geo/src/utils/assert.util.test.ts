import { describe, expect, it } from "vitest";
import {
    assertBoundingBox,
    assertLength,
    assertWholeNumber,
    readCoordinate,
    readPath,
    wrapLongitude,
} from "./assert.util.js";

const place = { functionName: "test", argument: "value" };

describe("readCoordinate", () => {
    it("wraps the longitude and copies the coordinate", () => {
        const coordinate = { latitude: 90, longitude: 540, name: "x" };

        expect(readCoordinate(coordinate, place)).toEqual({
            latitude: 90,
            longitude: -180,
        });
    });

    it.each([90.0001, -91, Number.NaN, Number.POSITIVE_INFINITY])(
        "refuses the latitude %s",
        (latitude) => {
            expect(() =>
                readCoordinate({ latitude, longitude: 0 }, place),
            ).toThrow("test: value.latitude must be from -90 to 90");
        },
    );

    it("refuses a longitude that is not finite", () => {
        expect(() =>
            readPath(
                [{ latitude: 0, longitude: Number.POSITIVE_INFINITY }],
                place,
            ),
        ).toThrow("test: value[0].longitude must be a finite number");
    });
});

describe("wrapLongitude", () => {
    it.each([
        [180, 180],
        [-180, -180],
        [181, -179],
        [-181, 179],
        [720, 0],
    ])("turns %s into %s", (input, output) => {
        expect(wrapLongitude(input)).toBe(output);
    });
});

describe("assertions", () => {
    it("refuses a bad box, length and whole number", () => {
        const box = { south: 1, west: 0, north: 0, east: 0 };

        expect(() => assertBoundingBox(box, place)).toThrow(RangeError);
        expect(() =>
            assertBoundingBox({ ...box, south: 0, east: 190 }, place),
        ).toThrow("west and east from -180 to 180");
        expect(() => assertLength(-1, place)).toThrow(RangeError);
        expect(() => assertLength(Number.NaN, place)).toThrow(RangeError);
        expect(() =>
            assertWholeNumber(1.5, { ...place, lower: 0, upper: 2 }),
        ).toThrow("test: value must be a whole number from 0 to 2");
    });

    it.each(["south", "west", "north", "east"])(
        "refuses a box whose %s is not finite",
        (side) => {
            const box = { south: 0, west: 0, north: 1, east: 1 };

            for (const value of [Number.NaN, Infinity, -Infinity]) {
                expect(() =>
                    assertBoundingBox({ ...box, [side]: value }, place),
                ).toThrow("test: value must be a box");
            }
        },
    );
});
