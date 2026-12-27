import { describe, expectTypeOf, it } from "vitest";
import type { DistributivePick } from "../index.js";

describe("DistributivePick", () => {
    it("picks from each member of a union", () => {
        type Event =
            | { type: "click"; x: number; at: Date }
            | { type: "key"; readonly key?: string; at: Date };
        expectTypeOf<
            DistributivePick<Event, "type" | "x" | "key">
        >().toEqualTypeOf<
            | { type: "click"; x: number }
            | { type: "key"; readonly key?: string }
        >();
    });

    it("handles index signatures and never", () => {
        expectTypeOf<
            DistributivePick<{ [key: string]: unknown; a: 1 }, "a">
        >().toEqualTypeOf<{ a: 1 }>();
        expectTypeOf<DistributivePick<never, never>>().toBeNever();
    });

    it("rejects a key no member has", () => {
        // @ts-expect-error "b" is not a key
        expectTypeOf<DistributivePick<{ a: 1 }, "b">>().toBeObject();
    });

    it("gives an empty object for an object with none of the keys", () => {
        expectTypeOf<
            DistributivePick<{ a: 1 } | { b: 2 }, "a">
        >().toEqualTypeOf<{ a: 1 } | Record<never, never>>();
    });
});
