/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { IsAny } from "../index.js";

describe("IsAny", () => {
    it("is true for any only", () => {
        expectTypeOf<IsAny<any>>().toEqualTypeOf<true>();
        expectTypeOf<IsAny<unknown>>().toEqualTypeOf<false>();
        expectTypeOf<IsAny<never>>().toEqualTypeOf<false>();
        expectTypeOf<IsAny<string | number>>().toEqualTypeOf<false>();
        expectTypeOf<
            IsAny<{ readonly a?: any; [key: string]: any }>
        >().toEqualTypeOf<false>();
    });
});
