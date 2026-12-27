import type { YAMLMap } from "yaml";
import { describe, expect, it } from "vitest";
import { CodemapNotesError } from "../notes/codemap-notes-error/codemap-notes-error.js";
import {
    endOfMap,
    findPair,
    keyStart,
    lineEnd,
    lineStart,
    parseNotesDocument,
} from "./notes-document.util.js";

const text = "schema: 1\nfile:\n    summary: A.\nnodes:\n";

describe("parseNotesDocument", () => {
    it("refuses an anchor, an alias and a merge key, naming the file", () => {
        for (const bad of [
            "schema: 1\nfile: &o\n    summary: A.\nnodes:\n    x: *o\n",
            "schema: 1\na: &a x\n",
            "schema: 1\n<<: {a: b}\n",
        ]) {
            expect(() => parseNotesDocument(bad, "/a.yml")).toThrow(
                CodemapNotesError,
            );
            expect(() => parseNotesDocument(bad, "/a.yml")).toThrow(
                "/a.yml uses a YAML anchor, alias or merge key",
            );
        }
    });
});

describe("notes document positions", () => {
    it("finds a key, its line and the line after a mapping", () => {
        const root = parseNotesDocument(text, "/a.yml").contents as YAMLMap;
        const file = findPair(root, "file");
        expect(findPair(root, "other")).toBeUndefined();

        if (file === undefined) {
            throw new Error("the file key must be found");
        }
        const start = text.indexOf("file:");
        expect(keyStart(file)).toBe(start);
        expect(lineStart(text, start + 3)).toBe(start);
        expect(lineEnd(text, start)).toBe(text.indexOf("    summary"));
        expect(lineEnd("last", 0)).toBe(5);
        expect(endOfMap(text, file.value as YAMLMap)).toBe(
            text.indexOf("nodes:"),
        );
    });

    it("rejects text that is not YAML or not a block mapping, naming the file", () => {
        expect(() => parseNotesDocument("a: [", "/a.yml")).toThrow(
            "/a.yml is not valid YAML",
        );
        expect(() => parseNotesDocument("- a", "/a.yml")).toThrow(
            "must be a block mapping",
        );
    });
});
