/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { SnakeCase } from "../index.js";

describe("SnakeCase", () => {
    it("splits words as the string package does", () => {
        expectTypeOf<SnakeCase<"userID">>().toEqualTypeOf<"user_id">();
        expectTypeOf<
            SnakeCase<"XMLHttpRequest">
        >().toEqualTypeOf<"xml_http_request">();
        expectTypeOf<
            SnakeCase<"created_at-v1.2">
        >().toEqualTypeOf<"created_at_v_1_2">();
        expectTypeOf<SnakeCase<"don't stop">>().toEqualTypeOf<"dont_stop">();
        expectTypeOf<SnakeCase<"">>().toEqualTypeOf<"">();
    });

    it("converts each member of a union", () => {
        expectTypeOf<SnakeCase<"a_b" | "c_d">>().toEqualTypeOf<"a_b" | "c_d">();
    });

    it("gives string for a text that is not one literal", () => {
        expectTypeOf<SnakeCase<string>>().toEqualTypeOf<string>();
        expectTypeOf<SnakeCase<any>>().toEqualTypeOf<string>();
        expectTypeOf<SnakeCase<`user_${string}`>>().toEqualTypeOf<string>();
        expectTypeOf<SnakeCase<never>>().toBeNever();
    });
});
