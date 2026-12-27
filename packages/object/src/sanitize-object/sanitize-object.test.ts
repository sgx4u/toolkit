import { describe, expect, it } from "vitest";
import { sanitizeObject } from "./sanitize-object.js";

describe("sanitizeObject", () => {
    it("removes unsafe keys at every depth", () => {
        const parsed = JSON.parse(
            '{"a":1,"__proto__":{"admin":true},"b":[{"constructor":1,"prototype":2}]}',
        ) as unknown;
        const clean = sanitizeObject(parsed);

        expect(clean).toEqual({ a: 1, b: [{}] });
        expect(Object.keys(clean as object)).toEqual(["a", "b"]);
        expect(sanitizeObject("x")).toBe("x");
    });

    it("keeps cycles and drops very deep data", () => {
        const node: Record<string, unknown> = {};
        node["self"] = node;
        const clean = sanitizeObject(node);
        expect(clean["self"]).toBe(clean);

        let deep: unknown = { constructor: 1 };
        for (let level = 0; level < 600; level += 1) deep = [deep];
        expect(JSON.stringify(sanitizeObject(deep))).not.toContain(
            "constructor",
        );
    });

    it("returns a class instance as it is", () => {
        class Box {
            prototype = 1;
        }
        const box = new Box();

        expect(sanitizeObject(box)).toBe(box);
        expect(sanitizeObject({ box }).box).toBe(box);
    });
});
