/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { PickByValue } from "../index.js";

describe("PickByValue", () => {
    type User = {
        readonly id: number;
        name?: string;
        role: "a" | "b";
        mixed: string | number;
    };

    it("keeps the properties whose value fits", () => {
        expectTypeOf<PickByValue<User, string>>().toEqualTypeOf<{
            name?: string;
            role: "a" | "b";
        }>();
        expectTypeOf<PickByValue<User, number>>().toEqualTypeOf<{
            readonly id: number;
        }>();
    });

    it("keeps any and never values, and handles unions", () => {
        expectTypeOf<
            PickByValue<{ a: any; b: never; c: unknown }, string>
        >().toEqualTypeOf<{ a: any; b: never }>();
        expectTypeOf<
            PickByValue<{ a: string } | { b: number }, string>
        >().toEqualTypeOf<{ a: string } | Record<never, never>>();
        expectTypeOf<PickByValue<never, string>>().toBeNever();
    });

    it("keeps an index signature whose value fits", () => {
        expectTypeOf<
            PickByValue<{ [key: string]: number }, number>
        >().toEqualTypeOf<{ [key: string]: number }>();
    });
});
