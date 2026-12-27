import { describe, expectTypeOf, it } from "vitest";
import type { JsonValue } from "../index.js";

describe("JsonValue", () => {
    it("takes JSON values and unions of them", () => {
        expectTypeOf<{
            a: [1, "b", null, true];
        }>().toExtend<JsonValue>();
        expectTypeOf<string | number | null>().toExtend<JsonValue>();
    });

    it("rejects undefined, functions, dates and undefined values", () => {
        expectTypeOf<undefined>().not.toExtend<JsonValue>();
        expectTypeOf<() => void>().not.toExtend<JsonValue>();
        expectTypeOf<Date>().not.toExtend<JsonValue>();
        expectTypeOf<{ a: string | undefined }>().not.toExtend<JsonValue>();
    });

    it("takes index signatures and readonly properties, not readonly arrays", () => {
        expectTypeOf<{ [key: string]: number }>().toExtend<JsonValue>();
        expectTypeOf<{ readonly a: 1 }>().toExtend<JsonValue>();
        expectTypeOf<readonly string[]>().not.toExtend<JsonValue>();
    });
});
