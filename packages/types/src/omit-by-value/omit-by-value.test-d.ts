/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { OmitByValue } from "../index.js";

describe("OmitByValue", () => {
    it("drops the properties whose value fits", () => {
        expectTypeOf<
            OmitByValue<
                { readonly id: number; name?: string; save(): void },
                () => void
            >
        >().toEqualTypeOf<{ readonly id: number; name?: string }>();
        expectTypeOf<
            OmitByValue<{ a?: string; b: number }, string>
        >().toEqualTypeOf<{ b: number }>();
    });

    it("drops any and never values, and handles unions", () => {
        expectTypeOf<
            OmitByValue<{ a: any; b: never; c: unknown }, string>
        >().toEqualTypeOf<{ c: unknown }>();
        expectTypeOf<
            OmitByValue<{ a: string } | { b: number }, string>
        >().toEqualTypeOf<Record<never, never> | { b: number }>();
        expectTypeOf<OmitByValue<never, string>>().toBeNever();
    });
});
