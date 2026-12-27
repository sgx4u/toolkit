import { describe, expectTypeOf, it } from "vitest";
import type { JsonObject } from "../index.js";

describe("JsonObject", () => {
    it("takes an object of JSON values", () => {
        expectTypeOf<{ a: 1; readonly b: null }>().toExtend<JsonObject>();
        expectTypeOf<{ [key: string]: string }>().toExtend<JsonObject>();
    });

    it("rejects arrays, null, primitives and undefined values", () => {
        expectTypeOf<string[]>().not.toExtend<JsonObject>();
        expectTypeOf<null>().not.toExtend<JsonObject>();
        expectTypeOf<string | { a: 1 }>().not.toExtend<JsonObject>();
        expectTypeOf<{ a: string | undefined }>().not.toExtend<JsonObject>();
        expectTypeOf<unknown>().not.toExtend<JsonObject>();
    });
});
