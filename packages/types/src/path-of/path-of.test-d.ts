/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { PathOf } from "../index.js";

describe("PathOf", () => {
    it("gives the paths of nested objects and arrays", () => {
        expectTypeOf<
            PathOf<{ user: { readonly name?: string; tags: string[] } }>
        >().toEqualTypeOf<
            "user" | "user.name" | "user.tags" | `user.tags[${number}]`
        >();
        expectTypeOf<PathOf<{ rows: { id: 1 }[] }>>().toEqualTypeOf<
            "rows" | `rows[${number}]` | `rows[${number}].id`
        >();
    });

    it("writes tuple items and a top-level array", () => {
        expectTypeOf<PathOf<{ pair: [1, { a: 2 }] }>>().toEqualTypeOf<
            "pair" | "pair[0]" | "pair[1]" | "pair[1].a"
        >();
        expectTypeOf<PathOf<string[]>>().toEqualTypeOf<`[${number}]`>();
    });

    it("stops at functions, dates, maps and sets", () => {
        expectTypeOf<
            PathOf<{ at: Date; run(): void; map: Map<string, 1>; set: Set<1> }>
        >().toEqualTypeOf<"at" | "run" | "map" | "set">();
    });

    it("leaves out keys a path cannot write", () => {
        const mark = Symbol("mark");
        expectTypeOf<
            PathOf<{ "a.b": 1; "c[0]": 2; "": 3; [mark]: 4; 5: 6; ok: 7 }>
        >().toEqualTypeOf<"5" | "ok">();
    });

    it("handles unions, optional parents, any, never and unknown", () => {
        expectTypeOf<PathOf<{ a: 1 } | { b?: { c: 2 } }>>().toEqualTypeOf<
            "a" | "b" | "b.c"
        >();
        expectTypeOf<PathOf<any>>().toEqualTypeOf<string>();
        expectTypeOf<PathOf<never>>().toBeNever();
        expectTypeOf<PathOf<unknown>>().toBeNever();
    });

    it("accepts any text of an index signature", () => {
        expectTypeOf<
            PathOf<{ [key: string]: number }>
        >().toEqualTypeOf<string>();
        expectTypeOf<"meta.anything">().toExtend<
            PathOf<{ meta: Record<string, number> }>
        >();
    });

    it("stops at 6 keys in a recursive type", () => {
        type Node = { next: Node };
        expectTypeOf<"next.next.next.next.next.next">().toExtend<
            PathOf<Node>
        >();
        expectTypeOf<"next.next.next.next.next.next.next">().not.toExtend<
            PathOf<Node>
        >();
    });

    it("adds no undefined for a tuple with an optional item", () => {
        expectTypeOf<PathOf<[string, number?]>>().toEqualTypeOf<
            "[0]" | "[1]"
        >();
    });

    it("takes brackets and dots under a value typed any", () => {
        type Path = PathOf<{ data: any; rows: any[] }>;
        expectTypeOf<
            "data" | "data.id" | "data[0].id" | "rows[0][1]" | "rows[0].id"
        >().toExtend<Path>();
        expectTypeOf<"data0">().not.toExtend<Path>();
    });

    it("leaves out a key with one bracket", () => {
        expectTypeOf<
            PathOf<{ "a[": 1; "b]": 2; ok: 3 }>
        >().toEqualTypeOf<"ok">();
    });
});
