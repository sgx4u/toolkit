import { describe, expect, it } from "vitest";
import { hasPath } from "./has-path.js";

describe("hasPath", () => {
    it("finds own properties", () => {
        const object = Object.freeze({ a: { b: undefined } });

        expect(hasPath({ object, path: "a.b" })).toBe(true);
        expect(hasPath({ object, path: "a.c" })).toBe(false);
        expect(hasPath({ object, path: "toString" })).toBe(false);
        expect(hasPath({ object, path: [] })).toBe(false);
    });
});
