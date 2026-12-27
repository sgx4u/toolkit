import { describe, expect, it } from "vitest";
import { encodeGeohash } from "../encode-geohash/encode-geohash.js";
import { decodeGeohash } from "./decode-geohash.js";

describe("decodeGeohash", () => {
    it("reads either case", () => {
        expect(decodeGeohash("U4PRUYDQQVJ")!.coordinate.latitude).toBeCloseTo(
            57.64911,
            5,
        );
    });

    it("writes back to the same geohash", () => {
        for (let turn = 1; turn <= 300; turn += 1) {
            const length = (turn % 20) + 1;
            const geohash = encodeGeohash({
                coordinate: {
                    latitude: ((turn * 0.618034) % 1) * 180 - 90,
                    longitude: ((turn * 0.414214) % 1) * 360 - 180,
                },
                length,
            });
            const { coordinate } = decodeGeohash(geohash)!;

            expect(encodeGeohash({ coordinate, length })).toBe(geohash);
        }
    });

    it.each(["", "abc", "ez s4", "a", "0".repeat(21)])(
        "gives undefined for %j",
        (text) => {
            expect(decodeGeohash(text)).toBeUndefined();
        },
    );
});
