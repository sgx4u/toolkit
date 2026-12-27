/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { KeysOfType } from "../index.js";

describe("KeysOfType", () => {
    it("gives the keys whose value fits", () => {
        expectTypeOf<
            KeysOfType<
                { readonly id: number; name: string; note?: string },
                string
            >
        >().toEqualTypeOf<"name" | "note">();
    });

    it("gives never when nothing fits", () => {
        expectTypeOf<KeysOfType<{ id: number }, string>>().toBeNever();
        expectTypeOf<KeysOfType<never, string>>().toBeNever();
    });

    it("reads unions, any values and index signatures", () => {
        expectTypeOf<
            KeysOfType<{ a: string } | { b: string }, string>
        >().toEqualTypeOf<"a" | "b">();
        expectTypeOf<KeysOfType<{ a: any }, string>>().toEqualTypeOf<"a">();
        expectTypeOf<
            KeysOfType<{ [key: string]: number }, number>
        >().toEqualTypeOf<string | number>();
    });
});
