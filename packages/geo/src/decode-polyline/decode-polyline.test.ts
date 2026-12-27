import { describe, expect, it } from "vitest";
import { decodePolyline } from "./decode-polyline.js";

describe("decodePolyline", () => {
    it("reads the Google example", () => {
        expect(
            decodePolyline({ polyline: "_p~iF~ps|U_ulLnnqC_mqNvxq`@" }),
        ).toEqual([
            { latitude: 38.5, longitude: -120.2 },
            { latitude: 40.7, longitude: -120.95 },
            { latitude: 43.252, longitude: -126.453 },
        ]);
        expect(decodePolyline({ polyline: "" })).toEqual([]);
    });

    it.each([
        "_p~iF",
        "_p~iF~ps|",
        "_p~iF ~ps|U",
        "~~~~~~~~~~~~~~?",
        "_p~iF~ps|U_p~iF~ps|U_p~iF~ps|U",
    ])("gives undefined for %j", (polyline) => {
        expect(decodePolyline({ polyline })).toBeUndefined();
    });

    it("refuses a bad precision", () => {
        expect(() => decodePolyline({ polyline: "", precision: -1 })).toThrow(
            "decodePolyline: precision",
        );
    });

    it("gives undefined for a number of too many groups", () => {
        expect(
            decodePolyline({ polyline: `${"_".repeat(300)}??` }),
        ).toBeUndefined();
    });
});
