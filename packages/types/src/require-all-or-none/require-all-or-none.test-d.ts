import { describe, expectTypeOf, it } from "vitest";
import type { RequireAllOrNone } from "../index.js";

describe("RequireAllOrNone", () => {
    type Options = RequireAllOrNone<
        { readonly host: string; user?: string; password?: string },
        "user" | "password"
    >;

    it("takes all of the named keys or none", () => {
        expectTypeOf<{ host: string }>().toExtend<Options>();
        expectTypeOf<{
            host: string;
            user: string;
            password: string;
        }>().toExtend<Options>();
        expectTypeOf<{ host: string; user: string }>().not.toExtend<Options>();
    });

    it("handles unions and never", () => {
        expectTypeOf<
            RequireAllOrNone<{ k: 1; a?: 1 } | { k: 2; a?: 2 }, "a">
        >().toEqualTypeOf<
            | { k: 1; a: 1 }
            | { k: 1; a?: never }
            | { k: 2; a: 2 }
            | { k: 2; a?: never }
        >();
        expectTypeOf<RequireAllOrNone<never, never>>().toBeNever();
    });

    it("takes named keys from any member", () => {
        expectTypeOf<
            RequireAllOrNone<{ a?: 1; b?: 1 } | { k: 2 }, "a" | "b">
        >().toEqualTypeOf<
            { a: 1; b: 1 } | { a?: never; b?: never } | { k: 2 }
        >();
    });
});
