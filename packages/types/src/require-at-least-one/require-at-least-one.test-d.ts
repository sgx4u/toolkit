import { describe, expectTypeOf, it } from "vitest";
import type { RequireAtLeastOne } from "../index.js";

describe("RequireAtLeastOne", () => {
    type Contact = { email?: string; phone?: string; readonly name: string };
    type Required = RequireAtLeastOne<Contact, "email" | "phone">;

    it("needs one of the named keys", () => {
        expectTypeOf<{ name: string; email: string }>().toExtend<Required>();
        expectTypeOf<{
            name: string;
            email: string;
            phone: string;
        }>().toExtend<Required>();
        expectTypeOf<{ name: string }>().not.toExtend<Required>();
    });

    it("uses every key by default", () => {
        expectTypeOf<RequireAtLeastOne<{ a?: 1; b?: 2 }>>().toEqualTypeOf<
            { a: 1; b?: 2 } | { a?: 1; b: 2 }
        >();
    });

    it("handles unions and never", () => {
        type Both = RequireAtLeastOne<
            { kind: "x"; a?: 1 } | { kind: "y"; a?: 2 },
            "a"
        >;
        expectTypeOf<Both>().toEqualTypeOf<
            { kind: "x"; a: 1 } | { kind: "y"; a: 2 }
        >();
        expectTypeOf<RequireAtLeastOne<never>>().toBeNever();
    });

    it("keeps an index signature beside a named key", () => {
        type Value = RequireAtLeastOne<{ [key: string]: unknown; a?: 1 }, "a">;
        expectTypeOf<Value>().toEqualTypeOf<{
            [key: string]: unknown;
            a: 1;
        }>();
    });

    it("gives each member of a union its own keys", () => {
        expectTypeOf<RequireAtLeastOne<{ a?: 1 } | { b?: 2 }>>().toEqualTypeOf<
            { a: 1 } | { b: 2 }
        >();

        type Event = RequireAtLeastOne<
            { kind: "a"; x?: 1 } | { kind: "b"; y?: 2 }
        >;
        expectTypeOf<Event>().toEqualTypeOf<
            { kind: "a"; x: 1 } | { kind: "b"; y: 2 }
        >();
    });

    it("takes named keys from any member", () => {
        expectTypeOf<
            RequireAtLeastOne<{ a?: 1 } | { b?: 2 }, "a" | "b">
        >().toEqualTypeOf<{ a: 1 } | { b: 2 }>();
        expectTypeOf<
            RequireAtLeastOne<{ a?: 1 } | { k: 2 }, "a">
        >().toEqualTypeOf<{ a: 1 } | { k: 2 }>();
    });

    it("counts every key when none is optional, and keeps an array", () => {
        expectTypeOf<RequireAtLeastOne<{ a: 1; b: 2 }>>().toEqualTypeOf<
            { a: 1; b?: 2 } | { a?: 1; b: 2 }
        >();
        expectTypeOf<RequireAtLeastOne<string[] | { a?: 1 }>>().toEqualTypeOf<
            string[] | { a: 1 }
        >();
    });
});
