/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { Brand, LiteralUnion, PathOf, PathValue } from "../index.js";

describe("PathValue", () => {
    type Data = {
        users: { readonly name: string; nick?: string }[];
        pair: [1, 2?];
        tags: Record<string, number>;
        at: Date;
    };

    it("reads both array forms", () => {
        expectTypeOf<PathValue<Data, "users[0].name">>().toEqualTypeOf<
            string | undefined
        >();
        expectTypeOf<PathValue<Data, "users.0.name">>().toEqualTypeOf<
            string | undefined
        >();
        expectTypeOf<PathValue<Data, "users">>().toEqualTypeOf<Data["users"]>();
        expectTypeOf<PathValue<Data, "users.length">>().toEqualTypeOf<number>();
    });

    it("reads tuples, records and missing paths", () => {
        expectTypeOf<PathValue<Data, "pair[0]">>().toEqualTypeOf<1>();
        expectTypeOf<PathValue<Data, "pair[1]">>().toEqualTypeOf<
            2 | undefined
        >();
        expectTypeOf<PathValue<Data, "pair[5]">>().toBeUndefined();
        expectTypeOf<PathValue<Data, "tags.any">>().toEqualTypeOf<
            number | undefined
        >();
        expectTypeOf<PathValue<Data, "missing.deeper">>().toBeUndefined();
        expectTypeOf<PathValue<Data, "at.getTime">>().toBeUndefined();
        expectTypeOf<PathValue<Data, "">>().toBeUndefined();
    });

    it("reads an item a tuple type declares without undefined", () => {
        type Data = {
            hosts: [string, ...string[]];
            ends: readonly [1, ...2[]];
        };
        expectTypeOf<PathValue<Data, "hosts[0]">>().toEqualTypeOf<string>();
        expectTypeOf<PathValue<Data, "ends.0">>().toEqualTypeOf<1>();
        expectTypeOf<PathValue<Data, "hosts[1]">>().toEqualTypeOf<
            string | undefined
        >();
        expectTypeOf<PathValue<Data, `hosts[${number}]`>>().toEqualTypeOf<
            string | undefined
        >();
    });

    it("reads every path PathOf gives", () => {
        expectTypeOf<
            PathValue<{ a: { b: 1 } }, PathOf<{ a: { b: 1 } }>>
        >().toEqualTypeOf<{ b: 1 } | 1>();
        expectTypeOf<
            PathValue<{ rows: { id: 1 }[] }, `rows[${number}].id`>
        >().toEqualTypeOf<1 | undefined>();
    });

    it("handles optional parents, unions, any, never and unknown", () => {
        expectTypeOf<PathValue<{ a?: { b: 1 } }, "a.b">>().toEqualTypeOf<
            1 | undefined
        >();
        expectTypeOf<PathValue<{ a: 1 } | { b: 2 }, "a">>().toEqualTypeOf<
            1 | undefined
        >();
        expectTypeOf<PathValue<any, "a.b">>().toBeAny();
        expectTypeOf<PathValue<{ a: unknown }, "a.b">>().toBeUnknown();
        expectTypeOf<PathValue<Data, string>>().toBeUnknown();
        expectTypeOf<PathValue<Data, never>>().toBeNever();
    });

    it("knows nothing past a part that is only a string or a number", () => {
        type Data = { a: { b: number; c: string }; list: { d: 1 }[] };
        expectTypeOf<PathValue<Data, `a.${string}`>>().toBeUnknown();
        expectTypeOf<PathValue<Data, `a[${string}]`>>().toBeUnknown();
        expectTypeOf<PathValue<Data, `a.${number}`>>().toBeUnknown();
        expectTypeOf<PathValue<Data, `list.${string}.d`>>().toBeUnknown();
        expectTypeOf<PathValue<Data, `list[${number}].d`>>().toEqualTypeOf<
            1 | undefined
        >();
        expectTypeOf<
            PathValue<Record<string, number>, `x_${string}`>
        >().toEqualTypeOf<number | undefined>();
    });

    it("reads nothing inside a branded string", () => {
        type Data = { id: Brand<string, "Id">; size: LiteralUnion<"sm"> };
        expectTypeOf<PathValue<Data, "id.length">>().toBeUndefined();
        expectTypeOf<PathValue<Data, "size.length">>().toBeUndefined();
    });

    it("reads a number key and any item of a tuple", () => {
        expectTypeOf<PathValue<{ 5: "a" }, "5">>().toEqualTypeOf<"a">();
        expectTypeOf<
            PathValue<{ rows: Record<number, 1> }, "rows.5">
        >().toEqualTypeOf<1 | undefined>();
        expectTypeOf<
            PathValue<{ pair: [1, 2] }, `pair[${number}]`>
        >().toEqualTypeOf<1 | 2 | undefined>();
    });
});
