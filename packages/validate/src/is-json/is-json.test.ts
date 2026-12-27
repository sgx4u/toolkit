import { describe, expect, it } from "vitest";
import { isJson } from "./is-json.js";

describe("isJson", () => {
    it("accepts every JSON value", () => {
        expect(isJson('{"ok":true}')).toBe(true);
        expect(isJson("[1, 2]")).toBe(true);
        expect(isJson('"text"')).toBe(true);
        expect(isJson("0")).toBe(true);
        expect(isJson("true")).toBe(true);
        expect(isJson("false")).toBe(true);
        expect(isJson("null")).toBe(true);
        expect(isJson("  []  ")).toBe(true);
    });

    it("rejects text JSON.parse cannot read", () => {
        expect(isJson("{ok:true}")).toBe(false);
        expect(isJson("{'a':1}")).toBe(false);
        expect(isJson("[1,]")).toBe(false);
        expect(isJson("")).toBe(false);
        expect(isJson("undefined")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isJson(`"${"a".repeat(100_000)}"`)).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
