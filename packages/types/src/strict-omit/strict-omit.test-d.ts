import { describe, expectTypeOf, it } from "vitest";
import type { StrictOmit } from "../index.js";

describe("StrictOmit", () => {
    it("drops the keys and keeps modifiers", () => {
        expectTypeOf<
            StrictOmit<{ readonly id: number; name?: string; key: 1 }, "key">
        >().toEqualTypeOf<{ readonly id: number; name?: string }>();
    });

    it("keeps index signatures and the members of a union", () => {
        expectTypeOf<
            StrictOmit<{ [key: string]: unknown; id: number; a: 1 }, "a">
        >().toEqualTypeOf<{ [key: string]: unknown; id: number }>();
        expectTypeOf<
            StrictOmit<{ a: 1; id: 1 } | { b: 2; id: 2 }, "id">
        >().toEqualTypeOf<{ a: 1 } | { b: 2 }>();
        expectTypeOf<StrictOmit<never, never>>().toBeNever();
    });

    it("rejects a key the type does not have", () => {
        // @ts-expect-error "nmae" is not a key
        expectTypeOf<StrictOmit<{ name: string }, "nmae">>().toBeObject();
    });
});
