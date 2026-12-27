import { describe, expectTypeOf, it } from "vitest";
import type { Last } from "../index.js";

describe("Last", () => {
    it("gives the last item of a tuple", () => {
        expectTypeOf<Last<["draft", "sent"]>>().toEqualTypeOf<"sent">();
        expectTypeOf<Last<readonly [1, 2]>>().toEqualTypeOf<2>();
        expectTypeOf<Last<[...string[], 3]>>().toEqualTypeOf<3>();
    });

    it("adds undefined when the list may be empty", () => {
        expectTypeOf<Last<[]>>().toBeUndefined();
        expectTypeOf<Last<string[]>>().toEqualTypeOf<string | undefined>();
        expectTypeOf<Last<readonly string[]>>().toEqualTypeOf<
            string | undefined
        >();
        expectTypeOf<Last<[1?]>>().toEqualTypeOf<1 | undefined>();
    });

    it("handles optional and rest items", () => {
        expectTypeOf<Last<[1, 2?]>>().toEqualTypeOf<1 | 2>();
        expectTypeOf<Last<[1, ...2[]]>>().toEqualTypeOf<1 | 2>();
    });

    it("handles unions and never", () => {
        expectTypeOf<Last<[1] | [2, 3]>>().toEqualTypeOf<1 | 3>();
        expectTypeOf<Last<never>>().toBeNever();
    });
});
