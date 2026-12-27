import { describe, expect, it } from "vitest";
import { zipObject } from "./zip-object.js";

describe("zipObject", () => {
    it("pairs keys with values", () => {
        expect(zipObject({ keys: ["a", "b"], values: [1, 2] })).toEqual({
            a: 1,
            b: 2,
        });
        expect(zipObject({ keys: ["a"], values: [] })).toEqual({
            a: undefined,
        });
        expect(zipObject({ keys: ["__proto__"], values: [{}] })).toEqual({});
    });
});
