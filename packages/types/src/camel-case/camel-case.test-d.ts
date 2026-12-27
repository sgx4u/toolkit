/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { CamelCase } from "../index.js";

describe("CamelCase", () => {
    it("splits words as the string package does", () => {
        expectTypeOf<CamelCase<"userID">>().toEqualTypeOf<"userId">();
        expectTypeOf<
            CamelCase<"XMLHttpRequest">
        >().toEqualTypeOf<"xmlHttpRequest">();
        expectTypeOf<
            CamelCase<"created_at-v1.2">
        >().toEqualTypeOf<"createdAtV12">();
        expectTypeOf<CamelCase<"don't stop">>().toEqualTypeOf<"dontStop">();
        expectTypeOf<CamelCase<"">>().toEqualTypeOf<"">();
    });

    it("gives string from 200 characters on", () => {
        type Fifty = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
        expectTypeOf<
            CamelCase<`${Fifty}${Fifty}${Fifty}${Fifty}`>
        >().toEqualTypeOf<string>();
        type FortyNine = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
        type Longest = `${Fifty}${Fifty}${Fifty}${FortyNine}`;
        expectTypeOf<CamelCase<Longest>>().toEqualTypeOf<Longest>();
    });

    it("converts each member of a union", () => {
        expectTypeOf<CamelCase<"a_b" | "c_d">>().toEqualTypeOf<"aB" | "cD">();
    });

    it("gives string for a text that is not one literal", () => {
        expectTypeOf<CamelCase<string>>().toEqualTypeOf<string>();
        expectTypeOf<CamelCase<any>>().toEqualTypeOf<string>();
        expectTypeOf<CamelCase<`user_${string}`>>().toEqualTypeOf<string>();
        expectTypeOf<CamelCase<never>>().toBeNever();
    });
});
