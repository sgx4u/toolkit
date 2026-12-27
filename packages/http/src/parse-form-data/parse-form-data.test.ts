import { describe, expect, it } from "vitest";
import { parseFormData } from "./parse-form-data.js";

/** A form with these entries. */
function createForm(...entries: [string, string | File][]): FormData {
    const formData = new FormData();
    for (const [name, value] of entries) formData.append(name, value);

    return formData;
}

describe("parseFormData", () => {
    it("gives every value of a repeated name", () => {
        const form = createForm(["a", "1"], ["b", ""], ["a", "2"]);
        expect(parseFormData(form)).toEqual({ a: ["1", "2"], b: "" });
    });

    it("keeps files and leaves out a file field left empty", () => {
        const file = new File(["x"], "x.txt");
        const form = createForm(
            ["avatar", new File([], "")],
            ["empty", new File([], "empty.txt")],
            ["photo", file],
        );
        const parsed = parseFormData(form);
        expect(Object.keys(parsed!)).toEqual(["empty", "photo"]);
        expect((parsed!["photo"] as File).name).toBe("x.txt");
    });

    it("reads brackets when asked", () => {
        const formData = createForm(["tag[]", "x"], ["user[name]", "Ada"]);
        expect(parseFormData(formData)).toEqual({
            "tag[]": "x",
            "user[name]": "Ada",
        });
        expect(parseFormData({ formData, arrayFormat: "bracket" })).toEqual({
            tag: ["x"],
            "user[name]": "Ada",
        });
        expect(parseFormData({ formData, nested: "bracket" })).toEqual({
            tag: ["x"],
            user: { name: "Ada" },
        });
    });

    it("cannot reach a prototype", () => {
        const formData = createForm(
            ["__proto__", "x"],
            ["__proto__[polluted]", "x"],
            ["a[constructor][prototype][polluted]", "x"],
        );
        expect(parseFormData({ formData, nested: "bracket" })).toEqual({});
        expect(({} as Record<string, unknown>)["polluted"]).toBeUndefined();
    });

    it("refuses too many entries and names that are too deep", () => {
        const formData = createForm(["a[b][c]", "1"], ["d", "2"]);
        const nested = "bracket";
        expect(parseFormData({ formData, maximumKeys: 1 })).toBeUndefined();
        expect(
            parseFormData({ formData, nested, maximumDepth: 1 }),
        ).toBeUndefined();
        expect(
            parseFormData({
                formData,
                nested,
                maximumDepth: 2,
                maximumKeys: 2,
            }),
        ).toEqual({ a: { b: { c: "1" } }, d: "2" });
        expect(() => parseFormData({ formData, maximumKeys: 0 })).toThrow(
            "parseFormData: maximumKeys must be a whole number of 1 or more, received 0",
        );
    });

    it.each(["constructor", "prototype"])("leaves out a nested %s", (key) => {
        const formData = createForm([`a[${key}]`, "x"], [key, "y"]);

        expect(parseFormData({ formData, nested: "bracket" })).toEqual({
            [key]: "y",
        });
    });

    it("keeps a file that has bytes but no name", () => {
        const file = new File(["x"], "");
        const parsed = parseFormData(createForm(["file", file]));

        expect(parsed?.["file"]).toBeInstanceOf(File);
    });

    it("refuses a maximumDepth of 0", () => {
        expect(() =>
            parseFormData({ formData: createForm(), maximumDepth: 0 }),
        ).toThrow(
            "parseFormData: maximumDepth must be a whole number of 1 or more, received 0",
        );
    });
});
