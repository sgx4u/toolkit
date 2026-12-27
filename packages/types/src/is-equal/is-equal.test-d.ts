/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { IsEqual } from "../index.js";

describe("IsEqual", () => {
    it("compares types exactly", () => {
        expectTypeOf<IsEqual<string, string>>().toEqualTypeOf<true>();
        expectTypeOf<IsEqual<1, number>>().toEqualTypeOf<false>();
        expectTypeOf<IsEqual<"a" | "b", "b" | "a">>().toEqualTypeOf<true>();
        expectTypeOf<IsEqual<"a" | "b", "a">>().toEqualTypeOf<false>();
    });

    it("counts readonly, optional and index signatures", () => {
        expectTypeOf<IsEqual<{ a?: 1 }, { a: 1 }>>().toEqualTypeOf<false>();
        expectTypeOf<
            IsEqual<{ readonly a: 1 }, { a: 1 }>
        >().toEqualTypeOf<false>();
        expectTypeOf<
            IsEqual<{ [key: string]: 1 }, { [key: string]: 1 }>
        >().toEqualTypeOf<true>();
    });

    it("tells any, never and unknown apart", () => {
        expectTypeOf<IsEqual<any, any>>().toEqualTypeOf<true>();
        expectTypeOf<IsEqual<any, unknown>>().toEqualTypeOf<false>();
        expectTypeOf<IsEqual<never, never>>().toEqualTypeOf<true>();
        expectTypeOf<IsEqual<any, never>>().toEqualTypeOf<false>();
    });
});
