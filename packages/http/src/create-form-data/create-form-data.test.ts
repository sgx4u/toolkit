import { describe, expect, it } from "vitest";
import { parseFormData } from "../parse-form-data/parse-form-data.js";
import { createFormData } from "./create-form-data.js";

describe("createFormData", () => {
    it("writes text, numbers and booleans and leaves out what is missing", () => {
        const formData = createFormData({
            values: {
                name: "Ada",
                age: 36,
                isAdmin: false,
                empty: "",
                note: null,
                other: undefined,
                none: [],
            },
        });
        expect([...formData]).toEqual([
            ["name", "Ada"],
            ["age", "36"],
            ["isAdmin", "false"],
            ["empty", ""],
        ]);
    });

    it("keeps the name of a file and sends a blob", () => {
        const formData = createFormData({
            values: {
                files: [new File(["a"], "a.txt"), new File(["b"], "b.txt")],
                blob: new Blob(["c"]),
            },
        });
        const names = formData.getAll("files").map((file) => {
            return (file as File).name;
        });
        expect(names).toEqual(["a.txt", "b.txt"]);
        expect((formData.get("blob") as File).name).toBe("blob");
    });

    it("writes a list with brackets", () => {
        const formData = createFormData({
            values: { tag: ["x", null, "y"] },
            arrayFormat: "bracket",
        });
        expect([...formData]).toEqual([
            ["tag[]", "x"],
            ["tag[]", "y"],
        ]);
    });

    it("writes nested values that parseFormData reads back", () => {
        const file = new File(["a"], "a.txt");
        const values = {
            user: { name: "Ada", "constructor-like": "x" },
            items: [{ price: "1", file }, { price: "2" }],
            grid: [["a", "b"], ["c"]],
        };
        const formData = createFormData({
            values,
            arrayFormat: "bracket",
            nested: "bracket",
        });
        expect([...formData.keys()]).toContain("items[0][price]");
        expect(parseFormData({ formData, nested: "bracket" })).toEqual(values);
    });

    it("refuses a nested value without nested", () => {
        for (const value of [{ b: 1 }, [[1]], [{ b: 1 }]]) {
            expect(() => createFormData({ values: { a: value } })).toThrow(
                RangeError,
            );
        }
    });
});
