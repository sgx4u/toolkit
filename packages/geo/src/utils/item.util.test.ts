import { describe, expect, it } from "vitest";
import { measureItems, readItems } from "./item.util.js";

const getCoordinate = (latitude: number) => ({ latitude, longitude: 0 });

describe("items", () => {
    it("are read and measured", () => {
        const [first] = measureItems([1], {
            functionName: "test",
            from: { latitude: 0, longitude: 0 },
            getCoordinate,
            unit: "kilometer",
        });

        expect(first!.distance).toBeCloseTo(111.195, 3);
    });

    it("name the item with a bad coordinate", () => {
        expect(() =>
            readItems([0, 91], { functionName: "test", getCoordinate }),
        ).toThrow("test: items[1].latitude");
    });
});
