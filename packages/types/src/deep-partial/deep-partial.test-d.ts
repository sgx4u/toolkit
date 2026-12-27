/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { DeepPartial } from "../index.js";

describe("DeepPartial", () => {
    it("makes every nested property optional", () => {
        expectTypeOf<
            DeepPartial<{ server: { readonly port: number; tags: string[] } }>
        >().toEqualTypeOf<{
            server?: { readonly port?: number; tags?: string[] };
        }>();
    });

    it("goes through arrays, tuples, maps and sets", () => {
        type Item = { a: number };
        expectTypeOf<DeepPartial<readonly Item[]>>().toEqualTypeOf<
            readonly { a?: number }[]
        >();
        expectTypeOf<DeepPartial<[Item, string]>>().toEqualTypeOf<
            [{ a?: number }, string]
        >();
        expectTypeOf<DeepPartial<Map<string, Item>>>().toEqualTypeOf<
            Map<string, { a?: number }>
        >();
        expectTypeOf<DeepPartial<ReadonlySet<Item>>>().toEqualTypeOf<
            ReadonlySet<{ a?: number }>
        >();
    });

    it("leaves functions, dates and primitives", () => {
        expectTypeOf<
            DeepPartial<{ at: Date; run: () => void; id: string }>
        >().toEqualTypeOf<{ at?: Date; run?: () => void; id?: string }>();
    });

    it("walks a plain name and message, not an exact Error", () => {
        expectTypeOf<
            DeepPartial<{ name: string; message: string }>
        >().toEqualTypeOf<{ name?: string; message?: string }>();
        expectTypeOf<DeepPartial<Error>>().toEqualTypeOf<Error>();
    });

    it("handles any, never, unknown, unions and index signatures", () => {
        expectTypeOf<DeepPartial<any>>().toBeAny();
        expectTypeOf<DeepPartial<never>>().toBeNever();
        expectTypeOf<DeepPartial<unknown>>().toBeUnknown();
        expectTypeOf<DeepPartial<{ a: { b: 1 } } | null>>().toEqualTypeOf<{
            a?: { b?: 1 };
        } | null>();
        expectTypeOf<DeepPartial<{ [key: string]: { a: 1 } }>>().toEqualTypeOf<{
            [key: string]: { a?: 1 } | undefined;
        }>();
    });

    it("works on a recursive type", () => {
        type Tree = { value: number; children: Tree[] };
        const tree = {} as Tree;
        const patch: DeepPartial<Tree> = tree;
        expectTypeOf(patch.children?.[0]?.value).toEqualTypeOf<
            number | undefined
        >();
    });

    it("keeps a built-in that is a member of a union", () => {
        expectTypeOf<DeepPartial<Date | { a: 1 }>>().toEqualTypeOf<
            Date | { a?: 1 }
        >();
    });
});

describe("DeepPartial depth", () => {
    it("goes down 20 levels and leaves deeper values", () => {
        type Tree = { id: 1; next: Tree };
        type Down<Value, Depth extends 0[]> = Value extends {
            next?: infer Next;
        }
            ? Depth extends [0, ...infer Rest extends 0[]]
                ? Down<NonNullable<Next>, Rest>
                : Value
            : Value;
        type Levels = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        const inside = {} as Down<DeepPartial<Tree>, Levels>;
        expectTypeOf(inside).not.toEqualTypeOf<Tree>();
        const last = {} as NonNullable<typeof inside.next>;
        expectTypeOf(last).toEqualTypeOf<Tree>();
    });

    it("keeps a nested any and a nested map-like built-in of a union", () => {
        type Data = { any: any; query: URLSearchParams | { b: 1 } };
        expectTypeOf<DeepPartial<Data>>().toEqualTypeOf<{
            any?: any;
            query?: URLSearchParams | { b?: 1 };
        }>();
        expectTypeOf<DeepPartial<ReadonlyMap<"k", { b: 1 }>>>().toEqualTypeOf<
            ReadonlyMap<"k", { b?: 1 }>
        >();
    });
});
