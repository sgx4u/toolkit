/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { PartialBy } from "../index.js";

describe("PartialBy", () => {
    it("makes the named keys optional and keeps readonly", () => {
        expectTypeOf<
            PartialBy<{ readonly id: number; name: string }, "id">
        >().toEqualTypeOf<{ readonly id?: number; name: string }>();
    });

    it("keeps the members of a union apart", () => {
        type Shape =
            { kind: "a"; id: string; a: number } | { kind: "b"; id: string };
        expectTypeOf<PartialBy<Shape, "id" | "a">>().toEqualTypeOf<
            { kind: "a"; id?: string; a?: number } | { kind: "b"; id?: string }
        >();
    });

    it("keeps index signatures, any and never", () => {
        expectTypeOf<
            PartialBy<{ [key: string]: unknown; id: number }, "id">
        >().toEqualTypeOf<{ [key: string]: unknown; id?: number }>();
        expectTypeOf<PartialBy<{ a: any; b: never }, "a">>().toEqualTypeOf<{
            a?: any;
            b: never;
        }>();
        expectTypeOf<PartialBy<never, never>>().toBeNever();
    });

    it("rejects a key the type does not have", () => {
        // @ts-expect-error "nam" is not a key
        expectTypeOf<PartialBy<{ name: string }, "nam">>().toBeObject();
    });
});
