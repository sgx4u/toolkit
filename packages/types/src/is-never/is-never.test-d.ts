/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { IsNever } from "../index.js";

describe("IsNever", () => {
    it("is true for never only", () => {
        expectTypeOf<IsNever<never>>().toEqualTypeOf<true>();
        expectTypeOf<IsNever<"a" & "b">>().toEqualTypeOf<true>();
        expectTypeOf<IsNever<any>>().toEqualTypeOf<false>();
        expectTypeOf<IsNever<unknown>>().toEqualTypeOf<false>();
        expectTypeOf<IsNever<string | never>>().toEqualTypeOf<false>();
        expectTypeOf<
            IsNever<{ readonly a?: never; [key: string]: undefined }>
        >().toEqualTypeOf<false>();
    });
});
