/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { Merge } from "../index.js";

describe("Merge", () => {
    it("lets the second win", () => {
        expectTypeOf<
            Merge<{ a: number; b: number }, { b: string; c: string }>
        >().toEqualTypeOf<{ a: number; b: string; c: string }>();
    });

    it("keeps either value where the second property is optional", () => {
        expectTypeOf<
            Merge<{ port: number; host: string }, { port?: string }>
        >().toEqualTypeOf<{ host: string; port: number | string }>();
        expectTypeOf<Merge<{ a?: 1 }, { a?: 2 }>>().toEqualTypeOf<{
            a?: 1 | 2;
        }>();
        expectTypeOf<Merge<{ a: 1 }, { b?: 2 }>>().toEqualTypeOf<{
            a: 1;
            b?: 2;
        }>();
    });

    it("keeps an undefined the second type declares", () => {
        expectTypeOf<
            Merge<{ a: number }, { a?: string | undefined }>
        >().toEqualTypeOf<{
            a: number | Required<{ a?: string | undefined }>["a"];
        }>();
    });

    it("drops readonly, as a spread does, and keeps index signatures", () => {
        expectTypeOf<
            Merge<{ readonly a: 1 }, { readonly b?: 2 }>
        >().toEqualTypeOf<{ a: 1; b?: 2 }>();
        expectTypeOf<
            Merge<{ [key: string]: number }, { id: number }>
        >().toEqualTypeOf<{ [key: string]: number; id: number }>();
    });

    it("merges each member of a union and handles any and never", () => {
        expectTypeOf<Merge<{ a: 1 } | { b: 2 }, { c: 3 }>>().toEqualTypeOf<
            { a: 1; c: 3 } | { b: 2; c: 3 }
        >();
        expectTypeOf<Merge<any, { a: 1 }>>().toBeAny();
        expectTypeOf<Merge<never, { a: 1 }>>().toBeNever();
    });

    it("tells the members of the second union apart", () => {
        expectTypeOf<Merge<{ a: 1 }, { a: 2 } | { b: 3 }>>().toEqualTypeOf<
            { a: 2 } | { a: 1; b: 3 }
        >();
    });

    it("keeps either object where both properties are optional", () => {
        expectTypeOf<
            Merge<{ a?: { b: 1 } }, { a?: { c: 2 } }>
        >().toEqualTypeOf<{ a?: { b: 1 } | { c: 2 } }>();
    });
});
