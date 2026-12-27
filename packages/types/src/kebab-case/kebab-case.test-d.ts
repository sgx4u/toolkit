/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { KebabCase } from "../index.js";

describe("KebabCase", () => {
    it("splits words as the string package does", () => {
        expectTypeOf<KebabCase<"userID">>().toEqualTypeOf<"user-id">();
        expectTypeOf<
            KebabCase<"XMLHttpRequest">
        >().toEqualTypeOf<"xml-http-request">();
        expectTypeOf<
            KebabCase<"created_at-v1.2">
        >().toEqualTypeOf<"created-at-v-1-2">();
        expectTypeOf<KebabCase<"don't stop">>().toEqualTypeOf<"dont-stop">();
        expectTypeOf<KebabCase<"">>().toEqualTypeOf<"">();
    });

    it("converts each member of a union", () => {
        expectTypeOf<KebabCase<"a_b" | "c_d">>().toEqualTypeOf<"a-b" | "c-d">();
    });

    it("gives string for a text that is not one literal", () => {
        expectTypeOf<KebabCase<string>>().toEqualTypeOf<string>();
        expectTypeOf<KebabCase<any>>().toEqualTypeOf<string>();
        expectTypeOf<KebabCase<`user_${string}`>>().toEqualTypeOf<string>();
        expectTypeOf<KebabCase<never>>().toBeNever();
    });
});
