import { describe, expect, it } from "vitest";
import { updatePath } from "./update-path.js";

describe("updatePath", () => {
    const update = (n: number = 0): number => n + 1;

    it("updates the value", () => {
        const object = Object.freeze({ a: Object.freeze({ n: 1 }) });

        expect(updatePath({ object, path: "a.n", update })).toEqual({
            a: { n: 2 },
        });
        expect(updatePath({ object, path: "b", update })).toEqual({
            a: { n: 1 },
            b: 1,
        });
    });
});
