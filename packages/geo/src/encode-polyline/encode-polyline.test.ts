import { describe, expect, it } from "vitest";
import { decodePolyline } from "../decode-polyline/decode-polyline.js";
import { encodePolyline } from "./encode-polyline.js";

describe("encodePolyline", () => {
    it("matches the single value of the Google documentation", () => {
        expect(
            encodePolyline({
                path: [{ latitude: 0, longitude: -179.9832104 }],
            }),
        ).toBe("?`~oia@");
    });

    it("comes back at each precision", () => {
        const path = [
            { latitude: 90, longitude: -180 },
            { latitude: -90, longitude: 180 },
            { latitude: 0.000001, longitude: -0.000001 },
            ...Array.from({ length: 200 }, (_, index) => ({
                latitude: ((index * 0.618034) % 1) * 180 - 90,
                longitude: ((index * 0.414214) % 1) * 360 - 180,
            })),
        ];
        for (const precision of [0, 5, 6, 10]) {
            const read = decodePolyline({
                polyline: encodePolyline({ path, precision }),
                precision,
            })!;

            expect(read).toHaveLength(path.length);
            for (const [index, point] of read.entries()) {
                const error = 0.5 * 10 ** -precision + 1e-9;

                expect(
                    Math.abs(point.latitude - path[index]!.latitude),
                ).toBeLessThanOrEqual(error);
                expect(
                    Math.abs(point.longitude - path[index]!.longitude),
                ).toBeLessThanOrEqual(error);
            }
        }
    });

    it("writes nothing for an empty path", () => {
        expect(encodePolyline({ path: [] })).toBe("");
    });

    it("refuses a bad precision", () => {
        expect(() => encodePolyline({ path: [], precision: 11 })).toThrow(
            "encodePolyline: precision",
        );
    });

    it("rounds a half away from zero on either side", () => {
        const write = (latitude: number) =>
            encodePolyline({
                path: [{ latitude, longitude: 0 }],
                precision: 0,
            });

        expect(write(0.5)).toBe(write(1));
        expect(write(-0.5)).toBe(write(-1));
    });
});
