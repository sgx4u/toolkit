import { describe, expect, it } from "vitest";
import { splitObject } from "./split-object.js";

describe("splitObject", () => {
    it("returns both parts", () => {
        const object = Object.freeze({ id: 1, name: "Ann" });

        expect(splitObject({ object, keys: ["id"] })).toEqual({
            picked: { id: 1 },
            omitted: { name: "Ann" },
        });
    });
});
