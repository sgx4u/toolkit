/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { PascalCase } from "../index.js";

describe("PascalCase", () => {
    it("splits words as the string package does", () => {
        expectTypeOf<PascalCase<"userID">>().toEqualTypeOf<"UserId">();
        expectTypeOf<
            PascalCase<"XMLHttpRequest">
        >().toEqualTypeOf<"XmlHttpRequest">();
        expectTypeOf<
            PascalCase<"created_at-v1.2">
        >().toEqualTypeOf<"CreatedAtV12">();
        expectTypeOf<PascalCase<"don't stop">>().toEqualTypeOf<"DontStop">();
        expectTypeOf<PascalCase<"">>().toEqualTypeOf<"">();
    });

    it("converts each member of a union", () => {
        expectTypeOf<PascalCase<"a_b" | "c_d">>().toEqualTypeOf<"AB" | "CD">();
    });

    it("gives string for a text that is not one literal", () => {
        expectTypeOf<PascalCase<string>>().toEqualTypeOf<string>();
        expectTypeOf<PascalCase<any>>().toEqualTypeOf<string>();
        expectTypeOf<PascalCase<`user_${string}`>>().toEqualTypeOf<string>();
        expectTypeOf<PascalCase<never>>().toBeNever();
    });
});
