import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { configJsonSchemaText, configSchema } from "./config-schema.js";

describe("configJsonSchemaText", () => {
    it("matches the committed schema/config.json, so a stale copy fails CI", () => {
        const committed = readFileSync(
            new URL("../../../schema/config.json", import.meta.url),
            "utf8",
        ).replaceAll("\r\n", "\n");
        expect(committed).toBe(configJsonSchemaText());
    });

    it("leaves the defaulted sections out of required and rejects unknown keys", () => {
        const jsonSchema = JSON.parse(configJsonSchemaText()) as {
            required: string[];
            additionalProperties: boolean;
        };
        expect([...jsonSchema.required].sort()).toEqual([
            "exclude",
            "include",
            "out",
            "packages",
            "root",
            "schema",
            "tsconfig",
        ]);
        expect(jsonSchema.additionalProperties).toBe(false);
    });

    it("accepts the template's $schema key", () => {
        const result = configSchema.safeParse({
            $schema: "https://unpkg.com/@sgx4u/codemap/schema/config.json",
            schema: 1,
            root: ".",
            tsconfig: "tsconfig.json",
            packages: [{ id: "pkg:a", name: "a", path: "." }],
            include: ["src/**/*.ts"],
            exclude: [],
            out: { facts: "facts", notes: "notes", view: "view" },
        });
        expect(result.success).toBe(true);
    });
});
