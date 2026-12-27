import { describe, expect, it } from "vitest";
import { interpolate } from "./interpolate.js";

describe("interpolate", () => {
    it("fills placeholders and does not evaluate", () => {
        expect(
            interpolate({ template: "Hi {name}", values: { name: "Ada" } }),
        ).toBe("Hi Ada");
        expect(interpolate({ template: "Hi {name}", values: {} })).toBe("Hi ");
        expect(
            interpolate({ template: "Hi {name}", values: {}, missing: "keep" }),
        ).toBe("Hi {name}");
        expect(
            interpolate({
                template: "Hi {{name}}",
                values: { name: "Ada" },
                pattern: "double-curly",
            }),
        ).toBe("Hi Ada");
    });

    it("keeps a failed placeholder as text", () => {
        expect(interpolate({ template: "a {", values: {} })).toBe("a {");
        expect(interpolate({ template: "a {}", values: {} })).toBe("a {}");
        expect(interpolate({ template: "a {name", values: {} })).toBe(
            "a {name",
        );
        expect(interpolate({ template: "a {na me}", values: {} })).toBe(
            "a {na me}",
        );
        expect(
            interpolate({
                template: "{{ name }}|{{name}}|{{  name}}",
                values: { name: "A" },
                pattern: "double-curly",
            }),
        ).toBe("A|A|A");
        expect(
            interpolate({
                template: "{{{name}}}",
                values: { name: "A" },
                pattern: "double-curly",
            }),
        ).toBe("{A}");
    });

    it("copies unicode templates and does not change a frozen object", () => {
        expect(interpolate({ template: "", values: {} })).toBe("");
        expect(interpolate({ template: "👨‍👩‍👧", values: {} })).toBe("👨‍👩‍👧");
        expect(interpolate({ template: "e\u0301", values: {} })).toBe(
            "e\u0301",
        );
        expect(interpolate({ template: "\uD800", values: {} })).toBe("\uD800");
        const values = Object.freeze({ name: "Ada" });
        const input = Object.freeze({ template: "Hi {name}", values });
        expect(interpolate(input)).toBe("Hi Ada");
        expect(values).toEqual({ name: "Ada" });
        expect(
            interpolate({ template: "{name}", values: { name: Symbol("x") } }),
        ).toBe("Symbol(x)");
        expect(
            interpolate({
                template: "{name}",
                values: {
                    name: {
                        toString() {
                            throw new Error("no");
                        },
                    },
                },
            }),
        ).toBe("undefined");
    });

    it("finishes a long template quickly", () => {
        const started = Date.now();
        expect(
            interpolate({ template: "{".repeat(100_000), values: {} }),
        ).toHaveLength(100_000);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("reads a key of millions of names", () => {
        const template = `{${"a.".repeat(5_000_000)}a}`;

        expect(interpolate({ template, values: {} })).toBe("");
    });
});

describe("interpolate with no value", () => {
    it.each([undefined, null])("treats %s as a missing key", (name) => {
        const template = "Hi {name}{user.name}!";
        const values = { name, user: { name } };

        expect(interpolate({ template, values })).toBe("Hi !");
        expect(interpolate({ template, values, missing: "keep" })).toBe(
            template,
        );
    });

    it("writes 0, false and an empty string", () => {
        expect(
            interpolate({
                template: "{a}|{b}|{c}",
                values: { a: 0, b: false, c: "" },
            }),
        ).toBe("0|false|");
    });
});

describe("interpolate with dotted keys", () => {
    it.each([
        ["{user.name}", { user: { name: "Ada" } }, "Ada"],
        ["{items.0}", { items: ["a"] }, "a"],
        ["{a.b}", { "a.b": "whole", a: { b: "nested" } }, "whole"],
        ["{a.b}", { a: null }, ""],
        ["{a.length}", { a: "text" }, ""],
        ["{a.constructor}", { a: {} }, ""],
        ["{constructor}", {}, ""],
        ["{a.__proto__.x}", { a: {} }, ""],
        ["{a.} {.a} {a..b}", { a: 1 }, "{a.} {.a} {a..b}"],
    ])("fills %j", (template, values, expected) => {
        expect(interpolate({ template, values })).toBe(expected);
    });

    it("keeps a double-curly key with a stray dot as text", () => {
        const template = "{{ a. }} {{a..b}} {{.a}} {{a b}}";

        expect(
            interpolate({
                template,
                values: { a: 1 },
                pattern: "double-curly",
            }),
        ).toBe(template);
    });
});
