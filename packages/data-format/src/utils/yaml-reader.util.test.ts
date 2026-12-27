import { describe, expect, it } from "vitest";
import { readYaml } from "./yaml-reader.util.js";

/** Reads with no merge keys. */
function read(text: string, isSingle = false): unknown {
    return readYaml({ text, isSingle, hasMergeKeys: false });
}

describe("readYaml", () => {
    it("gives one value for each document", () => {
        expect(read("a\n---\nb")).toEqual({
            success: true,
            value: ["a", "b"],
        });
    });

    it("refuses a second document when asked to", () => {
        expect(read("a\n---\nb", true)).toMatchObject({ success: false });
    });

    it.each([
        "%TAG ! !x-\n---\na",
        "%YAML 1.1\n---\na",
        "%YAML 1.2\n%YAML 1.2\n---\na",
        "%YAML 1.2\na",
        "[a]\n%YAML 1.2\n---\nb",
        "a: 1\n... b",
        "[a]\nb",
    ])("refuses %j", (text) => {
        expect(read(text)).toMatchObject({ success: false });
    });
});
