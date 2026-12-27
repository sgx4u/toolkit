/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { Awaitable } from "../index.js";

describe("Awaitable", () => {
    it("is the value or a promise of it", () => {
        expectTypeOf<Awaitable<string>>().toEqualTypeOf<
            string | PromiseLike<string>
        >();
        expectTypeOf<Promise<string>>().toExtend<Awaitable<string>>();
        expectTypeOf<Awaited<Awaitable<string>>>().toEqualTypeOf<string>();
    });

    it("handles unions, never, any and object values", () => {
        expectTypeOf<Awaited<Awaitable<1 | 2>>>().toEqualTypeOf<1 | 2>();
        expectTypeOf<Awaitable<never>>().toEqualTypeOf<PromiseLike<never>>();
        expectTypeOf<Awaitable<any>>().toBeAny();
        type Row = { readonly a?: 1; [key: string]: unknown };
        expectTypeOf<Row>().toExtend<Awaitable<Row>>();
    });
});
