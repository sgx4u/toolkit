import { describe, expectTypeOf, it } from "vitest";
import type { LiteralUnion } from "../index.js";

describe("LiteralUnion", () => {
    it("takes the literals and any value of the base type", () => {
        type Size = LiteralUnion<"sm" | "lg">;
        expectTypeOf<"sm">().toExtend<Size>();
        expectTypeOf<string>().toExtend<Size>();
        expectTypeOf<number>().not.toExtend<Size>();
        expectTypeOf<Size>().not.toEqualTypeOf<string>();
    });

    it("works with numbers and with never", () => {
        expectTypeOf<number>().toExtend<LiteralUnion<1 | 2, number>>();
        expectTypeOf<LiteralUnion<never>>().toExtend<string>();
    });

    it("can be used in optional and readonly properties", () => {
        type Props = { readonly size?: LiteralUnion<"sm"> };
        expectTypeOf<{ size: "17px" }>().toExtend<Props>();
        expectTypeOf<Record<never, never>>().toExtend<Props>();
    });
});
