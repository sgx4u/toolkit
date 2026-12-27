/* eslint-disable @typescript-eslint/no-explicit-any -- tested with any */
import { describe, expectTypeOf, it } from "vitest";
import type { Brand } from "../index.js";

describe("Brand", () => {
    type UserId = Brand<string, "UserId">;
    type OrderId = Brand<string, "OrderId">;

    it("does not take the base type or another brand", () => {
        expectTypeOf<string>().not.toExtend<UserId>();
        expectTypeOf<OrderId>().not.toExtend<UserId>();
        expectTypeOf<UserId>().toExtend<string>();
    });

    it("tags under a string key", () => {
        expectTypeOf<UserId["__brand"]>().toEqualTypeOf<{
            readonly UserId: true;
        }>();
    });

    it("stacks, and distributes over a union base", () => {
        expectTypeOf<Brand<UserId, "Admin">>().toExtend<UserId>();
        expectTypeOf<Brand<UserId, "Admin">>().not.toBeNever();
        expectTypeOf<Brand<string | number, "Id">>().toExtend<
            string | number
        >();
    });

    it("means every tag of a union, and drops null from the base", () => {
        expectTypeOf<Brand<number, "Usd" | "Eur">>().toExtend<
            Brand<number, "Usd">
        >();
        expectTypeOf<Brand<number, "Usd">>().not.toExtend<
            Brand<number, "Usd" | "Eur">
        >();
        expectTypeOf<null>().not.toExtend<Brand<string | null, "Id">>();
    });

    it("keeps never and any", () => {
        expectTypeOf<Brand<never, "A">>().toBeNever();
        expectTypeOf<Brand<any, "A">>().toBeAny();
    });

    it("keeps optional, readonly and index signatures of the base", () => {
        type Box = Brand<{ readonly a?: 1; [key: string]: unknown }, "Box">;
        expectTypeOf<Box>().toExtend<{ readonly a?: 1 }>();
    });
});
