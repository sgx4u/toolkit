import { describe, expect, it } from "vitest";
import { readKey } from "./read-key.util.js";

describe("readKey", () => {
    it("reads the item, a property or the result of a function", () => {
        const list = [{ id: 7 }, { id: 8 }];

        expect(readKey(list, 1)).toBe(list[1]);
        expect(readKey(list, 1, "id")).toBe(8);
        expect(
            readKey(list, 1, (item, index, array) => [item, index, array]),
        ).toEqual([list[1], 1, list]);
    });

    it("gives undefined for a property of a missing item", () => {
        expect(readKey([null], 0, "id")).toBeUndefined();
    });
});
