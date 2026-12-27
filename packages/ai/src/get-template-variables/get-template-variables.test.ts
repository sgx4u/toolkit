import { describe, expect, it } from "vitest";
import { getTemplateVariables } from "./get-template-variables.js";

describe("getTemplateVariables", () => {
    it("lists each name once, in order of first use", () => {
        expect(
            getTemplateVariables("Hi {{name}}, {{ name }} of {{city}}"),
        ).toEqual(["name", "city"]);
    });

    it("reads braces around a placeholder and skips what is not one", () => {
        expect(getTemplateVariables("{{{a}}} {b} {{c d}} {{}} {{e")).toEqual([
            "a",
        ]);
        expect(getTemplateVariables("")).toEqual([]);
        expect(getTemplateVariables("{{constructor}}")).toEqual([
            "constructor",
        ]);
    });

    it("finishes a long template quickly", () => {
        const started = Date.now();
        expect(getTemplateVariables("{{ ".repeat(50_000))).toEqual([]);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("lists a name with dots", () => {
        expect(getTemplateVariables("{{user.name}} {{.a}} {{b.}}")).toEqual([
            "user.name",
        ]);
    });

    it("lists a name with hyphens", () => {
        expect(
            getTemplateVariables("{{first-name}} {{-a}} {{b-}} {{c--d}}"),
        ).toEqual(["first-name"]);
    });
});
