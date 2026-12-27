import { describe, expectTypeOf, it } from "vitest";
import type { NonNullableBy } from "../index.js";

describe("NonNullableBy", () => {
    it("removes null and undefined from the named keys", () => {
        expectTypeOf<
            NonNullableBy<
                { id: number; email?: string | null; phone: string | null },
                "email"
            >
        >().toEqualTypeOf<{
            id: number;
            email: string;
            phone: string | null;
        }>();
    });

    it("handles unions, readonly and index signatures", () => {
        expectTypeOf<
            NonNullableBy<{ readonly a: 1 | null } | { b: 2 }, "a">
        >().toEqualTypeOf<{ readonly a: 1 } | { b: 2 }>();
        expectTypeOf<
            NonNullableBy<{ [key: string]: unknown; a: null }, "a">
        >().toEqualTypeOf<{ [key: string]: unknown; a: never }>();
        expectTypeOf<NonNullableBy<never, never>>().toBeNever();
    });
});
