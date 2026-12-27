import { describe, expect, it } from "vitest";
import { encodeGeohash } from "./encode-geohash.js";

const at = (latitude: number, longitude: number) => ({ latitude, longitude });

describe("encodeGeohash", () => {
    // From geohash.org and the Wikipedia article on geohashes.
    it.each([
        [57.64911, 10.40744, "u4pruydqqvj"],
        [42.6, -5.6, "ezs42"],
        [-25.382708, -49.265506, "6gkzwgjz"],
    ])("writes %s, %s as %s", (latitude, longitude, geohash) => {
        expect(
            encodeGeohash({
                coordinate: at(latitude, longitude),
                length: geohash.length,
            }),
        ).toBe(geohash);
    });

    it("has 9 characters by default", () => {
        expect(encodeGeohash({ coordinate: at(0, 0) })).toBe("s00000000");
    });

    it("writes the corners of the earth", () => {
        const corner = (latitude: number, longitude: number) =>
            encodeGeohash({
                coordinate: at(latitude, longitude),
                length: 4,
            });

        expect(corner(90, 180)).toBe("zzzz");
        expect(corner(-90, -180)).toBe("0000");
        expect(corner(90, -180)).toBe("bpbp");
        expect(corner(-90, 180)).toBe("pbpb");
    });

    it.each([0, 21, 1.5])("refuses the length %s", (length) => {
        expect(() => encodeGeohash({ coordinate: at(0, 0), length })).toThrow(
            "encodeGeohash: length",
        );
    });
});
