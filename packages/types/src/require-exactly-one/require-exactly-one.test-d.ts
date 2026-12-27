import { describe, expectTypeOf, it } from "vitest";
import type { RequireExactlyOne } from "../index.js";

describe("RequireExactlyOne", () => {
    type Source = RequireExactlyOne<
        { url?: string; file?: string; readonly size: number },
        "url" | "file"
    >;

    it("needs one of the named keys and no other", () => {
        expectTypeOf<{ size: number; url: string }>().toExtend<Source>();
        expectTypeOf<{ size: number }>().not.toExtend<Source>();
        expectTypeOf<{
            size: number;
            url: string;
            file: string;
        }>().not.toExtend<Source>();
    });

    it("handles the default keys, unions and never", () => {
        expectTypeOf<RequireExactlyOne<{ a?: 1; b?: 2 }>>().toEqualTypeOf<
            { a: 1; b?: never } | { a?: never; b: 2 }
        >();
        expectTypeOf<
            RequireExactlyOne<{ k: 1; a?: 1 } | { k: 2; a?: 2 }, "a">
        >().toEqualTypeOf<{ k: 1; a: 1 } | { k: 2; a: 2 }>();
        expectTypeOf<RequireExactlyOne<never>>().toBeNever();
    });

    it("gives each member of a union its own keys", () => {
        expectTypeOf<RequireExactlyOne<{ a?: 1 } | { b?: 2 }>>().toEqualTypeOf<
            { a: 1 } | { b: 2 }
        >();
        expectTypeOf<
            RequireExactlyOne<{ kind: "a"; x?: 1 } | { kind: "b"; y?: 2 }>
        >().toEqualTypeOf<{ kind: "a"; x: 1 } | { kind: "b"; y: 2 }>();
        expectTypeOf<
            RequireExactlyOne<{ a?: 1 } | { k: 2 }, "a">
        >().toEqualTypeOf<{ a: 1 } | { k: 2 }>();
    });
});
