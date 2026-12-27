import { describe, expect, it } from "vitest";
import { unflattenObject } from "./unflatten-object.js";

describe("unflattenObject", () => {
    it("builds nested data", () => {
        expect(
            unflattenObject(Object.freeze({ "a.b[0]": 1, "a.b.1": 2 })),
        ).toEqual({ a: { b: [1, 2] } });
        expect(unflattenObject({ "[0].a": 1 })).toEqual([{ a: 1 }]);
        expect(unflattenObject({})).toEqual({});
    });

    it("skips unsafe keys and huge indexes", () => {
        expect(
            unflattenObject({
                "__proto__.admin": 1,
                "a[0]": 1,
                "a[4000000000]": 2,
            }),
        ).toEqual({ a: [1] });
        expect(({} as Record<string, unknown>)["admin"]).toBeUndefined();
    });

    it("does not write into an input value", () => {
        const nested = Object.freeze({ x: 1 });

        expect(unflattenObject({ a: nested, "a.y": 2 })).toEqual({
            a: { x: 1, y: 2 },
        });
    });

    it("skips the length and any other named property of an array", () => {
        expect(
            unflattenObject({ "a[0]": 1, "a.length": -1, "a.name": 2 }),
        ).toStrictEqual({ a: [1] });
    });
});
