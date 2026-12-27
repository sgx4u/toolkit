import { describe, expectTypeOf, it } from "vitest";
import type { ExclusiveUnion } from "../index.js";

describe("ExclusiveUnion", () => {
    type Link = { readonly id: string; href: string };
    type Button = { readonly id: string; onClick?: () => void; type: "button" };
    type Menu = { readonly id: string; items: string[] };
    type Action = ExclusiveUnion<Link | Button | Menu>;

    it("takes the keys of one member only", () => {
        expectTypeOf<{ id: string; href: string }>().toExtend<Action>();
        expectTypeOf<{ id: string; items: string[] }>().toExtend<Action>();
        expectTypeOf<{
            id: string;
            href: string;
            items: string[];
        }>().not.toExtend<Action>();
    });

    it("keeps primitives, built-ins, any and never", () => {
        expectTypeOf<ExclusiveUnion<string | null>>().toEqualTypeOf<
            string | null
        >();
        expectTypeOf<ExclusiveUnion<Date | { a: 1 }>>().toEqualTypeOf<
            Date | { a: 1 }
        >();
        expectTypeOf<ExclusiveUnion<never>>().toBeNever();
    });

    it("ignores index signatures when it collects the keys", () => {
        type Value = ExclusiveUnion<{ [key: string]: unknown } | { a: 1 }>;
        expectTypeOf<{ a: 1 }>().toExtend<Value>();
        expectTypeOf<{ other: 2 }>().toExtend<Value>();
    });

    it("keeps an array and a tuple, and the objects beside them", () => {
        expectTypeOf<
            ExclusiveUnion<string[] | { include: string[] }>
        >().toEqualTypeOf<string[] | { include: string[] }>();
        expectTypeOf<
            ExclusiveUnion<readonly [number, number] | { x: number }>
        >().toEqualTypeOf<readonly [number, number] | { x: number }>();
    });
});
