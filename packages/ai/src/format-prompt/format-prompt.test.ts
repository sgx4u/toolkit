import { describe, expect, it } from "vitest";
import { formatPrompt } from "./format-prompt.js";

describe("formatPrompt", () => {
    it("fills each placeholder", () => {
        expect(
            formatPrompt({
                template: "Hi {{name}}, {{ name }}! You are {{age}} ({{ok}}).",
                values: { name: "Ada", age: 36, ok: false },
            }),
        ).toBe("Hi Ada, Ada! You are 36 (false).");
    });

    it("never reads a filled value as a template", () => {
        expect(
            formatPrompt({
                template: "{{a}} {{b}}",
                values: { a: "{{b}}", b: "x" },
            }),
        ).toBe("{{b}} x");
    });

    it("throws for a missing, undefined or null value", () => {
        const template: string = "Hi {{name}}";
        for (const values of [{}, { name: undefined }, { name: null }]) {
            expect(() =>
                formatPrompt({ template, values: values as never }),
            ).toThrow(RangeError);
        }
        expect(() => formatPrompt({ template, values: {} })).toThrow(
            "formatPrompt: values.name must be given, received undefined",
        );
    });

    it("asks TypeScript for the names of a literal template", () => {
        expect(() =>
            formatPrompt({
                template: "{{name}} of {{ city }}",
                // @ts-expect-error the value of `city` is missing
                values: { name: "Ada" },
            }),
        ).toThrow(RangeError);
        expect(
            formatPrompt({
                template: "{{name}}",
                // @ts-expect-error `nmae` is not a placeholder
                values: { name: "Ada", nmae: "x" },
            }),
        ).toBe("Ada");
        expect(
            formatPrompt({ template: "{{{name}}} {x}", values: { name: "A" } }),
        ).toBe("{A} {x}");
        expect(formatPrompt({ template: "none", values: {} })).toBe("none");
    });

    it("accepts any names when the template is not a literal", () => {
        const template: string = "{{a}}";
        expect(formatPrompt({ template, values: { a: 1n, b: 2 } })).toBe("1");
    });

    it("accepts any names beside those of a template with a string in it", () => {
        const header: string = "{{name}}";
        expect(
            formatPrompt({
                template: `Context: ${header}`,
                values: { name: "x" },
            }),
        ).toBe("Context: x");
        expect(
            formatPrompt({
                template: `${header} {{a}}`,
                values: { a: "1", name: "2" },
            }),
        ).toBe("2 1");
        expect(() =>
            formatPrompt({
                template: `${header} {{a}}`,
                // @ts-expect-error the written name `a` is missing
                values: { name: "2" },
            }),
        ).toThrow(RangeError);
    });

    it("refuses a name with a letter outside ASCII", () => {
        expect(() =>
            formatPrompt({
                template: "Bonjour {{ prénom }}",
                // @ts-expect-error the name cannot be a placeholder
                values: { prénom: "Ada" },
            }),
        ).toThrow("received prénom");
        expect(formatPrompt({ template: "{{#each}} é", values: {} })).toBe(
            "{{#each}} é",
        );
    });

    it("asks for the names behind a stray opening pair", () => {
        expect(
            formatPrompt({
                template: "Write {{ to open. Hi {{name}}",
                values: { name: "Ada" },
            }),
        ).toBe("Write {{ to open. Hi Ada");
        expect(() =>
            formatPrompt({
                template: "{{ opens. {{city}}, {{name}}",
                // @ts-expect-error the value of `city` is missing
                values: { name: "Ada" },
            }),
        ).toThrow(RangeError);
    });

    it("types a long literal template", () => {
        expect(
            formatPrompt({
                template:
                    "{{v0}}{{v1}}{{v2}}{{v3}}{{v4}}{{v5}}{{v6}}{{v7}}{{v8}}{{v9}}{{v10}}{{v11}}{{v12}}{{v13}}{{v14}}{{v15}}{{v16}}{{v17}}{{v18}}{{v19}}{{v20}}{{v21}}{{v22}}{{v23}}{{v24}}{{v25}}{{v26}}{{v27}}{{v28}}{{v29}}{{v30}}{{v31}}{{v32}}{{v33}}{{v34}}{{v35}}{{v36}}{{v37}}{{v38}}{{v39}}{{v40}}{{v41}}{{v42}}{{v43}}{{v44}}{{v45}}{{v46}}{{v47}}{{v48}}{{v49}}{{v50}}{{v51}}{{v52}}{{v53}}{{v54}}{{v55}}{{v56}}{{v57}}{{v58}}{{v59}}",
                values: {
                    v0: 1,
                    v1: 1,
                    v2: 1,
                    v3: 1,
                    v4: 1,
                    v5: 1,
                    v6: 1,
                    v7: 1,
                    v8: 1,
                    v9: 1,
                    v10: 1,
                    v11: 1,
                    v12: 1,
                    v13: 1,
                    v14: 1,
                    v15: 1,
                    v16: 1,
                    v17: 1,
                    v18: 1,
                    v19: 1,
                    v20: 1,
                    v21: 1,
                    v22: 1,
                    v23: 1,
                    v24: 1,
                    v25: 1,
                    v26: 1,
                    v27: 1,
                    v28: 1,
                    v29: 1,
                    v30: 1,
                    v31: 1,
                    v32: 1,
                    v33: 1,
                    v34: 1,
                    v35: 1,
                    v36: 1,
                    v37: 1,
                    v38: 1,
                    v39: 1,
                    v40: 1,
                    v41: 1,
                    v42: 1,
                    v43: 1,
                    v44: 1,
                    v45: 1,
                    v46: 1,
                    v47: 1,
                    v48: 1,
                    v49: 1,
                    v50: 1,
                    v51: 1,
                    v52: 1,
                    v53: 1,
                    v54: 1,
                    v55: 1,
                    v56: 1,
                    v57: 1,
                    v58: 1,
                    v59: 1,
                },
            }),
        ).toHaveLength(60);
    });

    it("fills a name with dots", () => {
        expect(
            formatPrompt({
                template: "Hi {{user.name}}",
                values: { "user.name": "Ada" },
            }),
        ).toBe("Hi Ada");
        const template: string = "Hi {{user.name}}";
        expect(() => formatPrompt({ template, values: {} })).toThrow(
            RangeError,
        );
    });

    it("fills a name with hyphens", () => {
        expect(
            formatPrompt({
                template: "Hi {{ first-name }} {{user.last-name}}",
                values: { "first-name": "Ada", "user.last-name": "$& L" },
            }),
        ).toBe("Hi Ada $& L");
        expect(() =>
            formatPrompt({
                template: "Hi {{first-name}}",
                // @ts-expect-error the value of `first-name` is missing
                values: {},
            }),
        ).toThrow("values.first-name must be given");
        expect(
            formatPrompt({
                template: "{{-a}} {{b-}} {{c--d}} {{first name}}",
                values: {},
            }),
        ).toBe("{{-a}} {{b-}} {{c--d}} {{first name}}");
        expect(() =>
            formatPrompt({ template: "{{pré-nom}}" as string, values: {} }),
        ).toThrow("received pré-nom");
    });
});
