import { describe, expect, it } from "vitest";
import type { NodeFactType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { isNoteRequired } from "./is-note-required.js";

function node(kind: string, exported: boolean): NodeFactType {
    return kind === "file"
        ? { id: "src/a.ts", kind: "file", line: 1 }
        : ({
              id: "src/a.ts#x",
              kind,
              line: 1,
              exported,
              factsHash: "",
              bodyHash: "",
          } as NodeFactType);
}

describe("isNoteRequired", () => {
    it("matches a node by its kind", () => {
        expect(isNoteRequired(node("file", false), ["file"])).toBe(true);
        expect(isNoteRequired(node("nest-route", false), ["nest-route"])).toBe(
            true,
        );
        expect(isNoteRequired(node("const", false), ["nest-route"])).toBe(
            false,
        );
    });

    it("matches every exported declaration with exported, but never the file", () => {
        expect(isNoteRequired(node("type", true), ["exported"])).toBe(true);
        expect(isNoteRequired(node("method", true), ["exported"])).toBe(true);
        expect(isNoteRequired(node("type", false), ["exported"])).toBe(false);
        expect(
            isNoteRequired(node("file", false), [
                "exported",
                "internal-function",
            ]),
        ).toBe(false);
    });

    it("matches a function that is not exported with internal-function", () => {
        expect(
            isNoteRequired(node("function", false), ["internal-function"]),
        ).toBe(true);
        expect(
            isNoteRequired(node("function", true), ["internal-function"]),
        ).toBe(false);
        expect(
            isNoteRequired(node("const", false), ["internal-function"]),
        ).toBe(false);
    });

    it.each(["hook", "react-component", "method"])(
        "leaves a %s that is not exported out of internal-function",
        (kind) => {
            expect(
                isNoteRequired(node(kind, false), ["internal-function"]),
            ).toBe(false);
        },
    );
});
