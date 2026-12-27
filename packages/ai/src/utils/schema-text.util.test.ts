import { describe, expect, it } from "vitest";
import { readSchemaText } from "./schema-text.util.js";

const standard = (write: (options: { target: string }) => object) => ({
    "~standard": { jsonSchema: { input: write, output: write } },
});

describe("readSchemaText", () => {
    it("writes a plain schema", () => {
        expect(readSchemaText({ type: "string" }, "input")).toBe(
            '{"type":"string"}',
        );
    });

    it("asks a Standard JSON Schema for a draft it can write", () => {
        const schema = standard(({ target }) => {
            if (target !== "draft-07") throw new Error("no");
            return { type: "number" };
        });
        expect(readSchemaText(schema, "output")).toBe('{"type":"number"}');
    });

    it("reads a plain object with a hidden ~standard as it is", () => {
        const schema = Object.defineProperty({ type: "string" }, "~standard", {
            value: standard(() => ({ type: "number" }))["~standard"],
        });
        expect(readSchemaText(schema, "input")).toBe('{"type":"string"}');
    });

    it.each([
        ["a plain object that lists it", standard(() => ({ type: "number" }))],
        [
            "a function, as an ArkType type is",
            Object.assign(
                () => undefined,
                standard(() => ({ type: "number" })),
            ),
        ],
        [
            "a class instance that hides it",
            Object.defineProperty(new (class Schema {})(), "~standard", {
                value: standard(() => ({ type: "number" }))["~standard"],
            }),
        ],
    ])("asks a library schema: %s", (_, schema) => {
        expect(readSchemaText(schema, "input")).toBe('{"type":"number"}');
    });

    it("gives undefined for a schema that cannot be written", () => {
        const cycle: Record<string, unknown> = {};
        cycle["self"] = cycle;
        expect(readSchemaText(cycle, "input")).toBeUndefined();
        expect(readSchemaText({ "~standard": {} }, "input")).toBeUndefined();
    });
});
