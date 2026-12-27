import { describe, expectTypeOf, it } from "vitest";
import type { RequiredBy } from "../index.js";

describe("RequiredBy", () => {
    it("makes the named keys required and keeps null and readonly", () => {
        expectTypeOf<
            RequiredBy<{ readonly id?: number | null; name?: string }, "id">
        >().toEqualTypeOf<{ readonly id: number | null; name?: string }>();
    });

    it("handles unions and index signatures", () => {
        expectTypeOf<RequiredBy<{ a?: 1 } | { b?: 2 }, "a">>().toEqualTypeOf<
            { a: 1 } | { b?: 2 }
        >();
        expectTypeOf<
            RequiredBy<{ [key: string]: unknown; id?: number }, "id">
        >().toEqualTypeOf<{ [key: string]: unknown; id: number }>();
        expectTypeOf<RequiredBy<never, never>>().toBeNever();
    });

    it("rejects a key the type does not have", () => {
        // @ts-expect-error "nam" is not a key
        expectTypeOf<RequiredBy<{ name?: string }, "nam">>().toBeObject();
    });
});
