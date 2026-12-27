/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { UnionToIntersection } from "../index.js";

describe("UnionToIntersection", () => {
    it("turns a union into an intersection", () => {
        expectTypeOf<
            UnionToIntersection<{ readonly a: 1 } | { b?: 2 }>
        >().toEqualTypeOf<{ readonly a: 1 } & { b?: 2 }>();
    });

    it("handles never, any, boolean and index signatures", () => {
        expectTypeOf<UnionToIntersection<never>>().toBeUnknown();
        expectTypeOf<UnionToIntersection<any>>().toBeAny();
        expectTypeOf<UnionToIntersection<boolean>>().toBeNever();
        expectTypeOf<
            UnionToIntersection<{ [key: string]: number } | { a: 1 }>
        >().toEqualTypeOf<{ [key: string]: number } & { a: 1 }>();
    });
});
