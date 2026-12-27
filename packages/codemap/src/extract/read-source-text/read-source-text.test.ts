import { Node, ts } from "ts-morph";
import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../test/in-memory-source-files.js";
import { readSourceText } from "./read-source-text.js";

function readAlias(text: string): string {
    const alias = createInMemorySourceFile(text).getTypeAliasOrThrow("T");
    return readSourceText(alias.getTypeNodeOrThrow());
}

describe("readSourceText", () => {
    it("drops line, block and JSDoc comments", () => {
        expect(
            readAlias(
                "type T = {\n  /** doc */\n  a: string; // note\n  /* block */ b: number;\n};",
            ),
        ).toBe("{ a: string; b: number; }");
    });

    it("keeps a comment inside a string or template literal", () => {
        expect(readAlias('type T = "a // not a comment";')).toBe(
            '"a // not a comment"',
        );
        expect(readAlias("type T = `x${string}/* y */`;")).toBe(
            "`x${string}/* y */`",
        );
    });

    it("joins tokens that touch and separates those that do not", () => {
        expect(readAlias("type T = Array<string>[ ];")).toBe(
            "Array<string>[ ]",
        );
        expect(readAlias("type T = a/* c */|b;")).toBe("a |b");
    });

    it("reads line breaks as one space, CRLF included", () => {
        expect(readAlias("type T = {\r\n a: 1\r\n};")).toBe("{ a: 1 }");
    });

    it("writes a replaced subtree as the text given and reads nothing inside it", () => {
        const sourceFile = createInMemorySourceFile(
            "const x = f(() => { /* body */ return 1; }, 2);",
        );
        const call = sourceFile.getFirstDescendantOrThrow(
            Node.isCallExpression,
        );
        expect(
            readSourceText(call, (node) =>
                ts.isArrowFunction(node) ? "FN" : undefined,
            ),
        ).toBe("f(FN, 2)");
    });
});
