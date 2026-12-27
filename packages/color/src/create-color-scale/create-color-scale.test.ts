import { describe, expect, it } from "vitest";
import { formatColor } from "../format-color/format-color.js";
import type { ColorInputType } from "../types/color.type.js";
import { createColorScale } from "./create-color-scale.js";

describe("createColorScale", () => {
    it("runs from the first stop to the last", () => {
        expect(
            createColorScale({ stops: ["white", "black"], count: 3 })?.map(hex),
        ).toEqual(["#ffffff", "#636363", "#000000"]);
        expect(
            createColorScale({
                stops: ["red", "lime", "blue"],
                count: 5,
                space: "srgb",
            })?.map(hex),
        ).toEqual(["#ff0000", "#808000", "#00ff00", "#008080", "#0000ff"]);
    });

    it("handles one stop and small counts", () => {
        expect(
            createColorScale({ stops: ["red"], count: 2 })?.map(hex),
        ).toEqual(["#ff0000", "#ff0000"]);
        expect(
            createColorScale({ stops: ["red", "blue"], count: 1 })?.map(hex),
        ).toEqual(["#ff0000"]);
        expect(createColorScale({ stops: ["red"], count: 0 })).toEqual([]);
    });

    it("gives undefined when there is no answer", () => {
        expect(createColorScale({ stops: [], count: 3 })).toBeUndefined();
        expect(createColorScale({ stops: ["nope"], count: 3 })).toBeUndefined();
        expect(
            createColorScale({ stops: ["red"], count: 10_000 }),
        ).toHaveLength(10_000);
        for (const count of [-1, 1.5, Number.NaN, 10_001, 1e308]) {
            expect(createColorScale({ stops: ["red"], count })).toBeUndefined();
        }
    });
});

function hex(color: ColorInputType | undefined): string | undefined {
    return color === undefined
        ? undefined
        : formatColor({ color, format: "hex" });
}
