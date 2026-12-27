import { describe, expect, it } from "vitest";
import {
    getCell,
    getCellBox,
    readCell,
    readCellIndex,
    writeCell,
} from "./geohash.util.js";

/** A repeatable spread of places over the whole earth. */
function createPlace(turn: number): { latitude: number; longitude: number } {
    return {
        latitude: ((turn * 0.618034) % 1) * 180 - 90,
        longitude: ((turn * 0.414214) % 1) * 360 - 180,
    };
}

describe("geohash cells", () => {
    it("write and read back at every length", () => {
        for (let length = 1; length <= 20; length += 1) {
            const place = createPlace(length);
            const cell = getCell(place, length);
            const box = getCellBox(cell);

            expect(readCell(writeCell(cell))).toEqual(cell);
            expect(place.latitude).toBeGreaterThanOrEqual(box.south);
            expect(place.latitude).toBeLessThanOrEqual(box.north);
            expect(place.longitude).toBeGreaterThanOrEqual(box.west);
            expect(place.longitude).toBeLessThanOrEqual(box.east);
        }
    });

    it("count in the order of the text", () => {
        expect(readCellIndex("0")).toBe(0);
        expect(readCellIndex("10") - readCellIndex("0z")).toBe(1);
    });
});
