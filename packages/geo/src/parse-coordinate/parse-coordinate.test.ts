import { describe, expect, it } from "vitest";
import { formatCoordinate } from "../format-coordinate/format-coordinate.js";
import { parseCoordinate } from "./parse-coordinate.js";

const paris = { latitude: 48.8584, longitude: 2.2945 };

describe("parseCoordinate", () => {
    it.each([
        "48.8584, 2.2945",
        "48.8584 2.2945",
        "48.8584;2.2945",
        " +48.8584 , +2.2945 ",
        "48.8584° N, 2.2945° E",
        "48.8584N 2.2945E",
        "N 48.8584, E 2.2945",
        "N48.8584 E2.2945",
        "N48.8584, 2.2945E",
        "48.8584N, E2.2945",
        "2.2945 E, 48.8584 N",
        "48.8584° 2.2945°",
    ])("reads %s", (text) => {
        expect(parseCoordinate(text)).toEqual(paris);
    });

    it.each([
        `40°26'46"N 79°58'56"W`,
        "40° 26′ 46″ N, 79° 58′ 56″ W",
        "40 26 46 N 79 58 56 W",
        "N 40 26 46, W 79 58 56",
        "40º26’46” n, 79º58’56” w",
        "40°26′46'' N 79°58′56'' W",
    ])("reads degrees, minutes and seconds: %s", (text) => {
        const read = parseCoordinate(text)!;

        expect(read.latitude).toBeCloseTo(40.446111, 6);
        expect(read.longitude).toBeCloseTo(-79.982222, 6);
    });

    it("reads decimal minutes, the poles and the antimeridian", () => {
        const read = parseCoordinate("40°26.767′ N 79°58.933′ W")!;

        expect(read.latitude).toBeCloseTo(40.446117, 6);
        expect(parseCoordinate("-90, -180")).toEqual({
            latitude: -90,
            longitude: -180,
        });
        expect(parseCoordinate("90° N, 180° E")).toEqual({
            latitude: 90,
            longitude: 180,
        });
        expect(parseCoordinate("0° S 0° W")).toEqual({
            latitude: 0,
            longitude: 0,
        });
        expect(parseCoordinate("−33.5, 151")!.latitude).toBe(-33.5);
    });

    it("reads unmarked minutes when the values are separated", () => {
        expect(parseCoordinate("48 30, 2 15")).toEqual({
            latitude: 48.5,
            longitude: 2.25,
        });
    });

    it.each([
        "",
        "48.8584",
        "1, 2, 3",
        "1 2 3 4",
        "48,8584 2,2945",
        "91, 0",
        "0, 181",
        "10°60′N 1°E",
        "10.5°30′N 1°E",
        "-10°N 1°E",
        "10°-30′N 1°E",
        "10 N 20 N",
        "10 E 20 W",
        "10 N, 20",
        "10′ 20′",
        "10°′N 20°E",
        "10°° N 20° E",
        "N 10 E",
        "N 10 20 E",
        "N 10 N, 20 E",
        "N 10° N 20° E",
        "10 N 30, 20 E",
        "10 5 N 20 E 5",
        "1-2",
        "48.8584, 2.2945 and more",
        `1 ${"1".repeat(200)}`,
    ])("gives undefined for %j", (text) => {
        expect(parseCoordinate(text)).toBeUndefined();
    });

    it("reads text of up to 100 characters", () => {
        expect(parseCoordinate("48.8584, 2.2945".padEnd(100, "0"))).toEqual(
            paris,
        );
        expect(
            parseCoordinate("48.8584, 2.2945".padEnd(101, "0")),
        ).toBeUndefined();
    });

    it("reads back what formatCoordinate writes", () => {
        for (let turn = 1; turn <= 300; turn += 1) {
            const coordinate = {
                latitude: ((turn * 0.618034) % 1) * 180 - 90,
                longitude: ((turn * 0.414214) % 1) * 360 - 180,
            };
            for (const format of [
                "decimal",
                "degreesMinutesSeconds",
            ] as const) {
                const read = parseCoordinate(
                    formatCoordinate({ coordinate, format }),
                )!;

                expect(read.latitude).toBeCloseTo(coordinate.latitude, 4);
                expect(read.longitude).toBeCloseTo(coordinate.longitude, 4);
            }
        }
    });
});
