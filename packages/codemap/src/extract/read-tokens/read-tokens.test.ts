import { describe, expect, it } from "vitest";
import {
    createInMemorySourceFile,
    createInMemorySourceFiles,
} from "../../../test/in-memory-source-files.js";
import { readTokens } from "./read-tokens.js";

function readFileTokens(text: string, filePath?: string): string[] {
    const sourceFile = createInMemorySourceFile(text, filePath);
    return readTokens({ nodes: [sourceFile] });
}

describe("readTokens", () => {
    it("reads tokens in order without comments, JSDoc or whitespace", () => {
        expect(
            readFileTokens(
                "/** Doc. */\nexport function add(a: number) {\n    // note\n    return a + 1; /* end */\n}\n",
            ),
        ).toEqual([
            "export",
            "function",
            "add",
            "(",
            "a",
            ":",
            "number",
            ")",
            "{",
            "return",
            "a",
            "+",
            "1",
            ";",
            "}",
        ]);
    });

    it("gives the same tokens for CRLF and LF, also inside a template literal", () => {
        const lf = "const text = `a\nb`;\nexport { text };\n";
        expect(readFileTokens(lf.replace(/\n/g, "\r\n"))).toEqual(
            readFileTokens(lf),
        );
        expect(readFileTokens(lf)).toContain("`a\nb`");
    });

    it("collapses whitespace in JSX text and drops whitespace-only JSX text", () => {
        const tokens = readFileTokens(
            "export const view = (\n    <p>\n        Hello\n        world\n    </p>\n);\n",
            "/repo/src/view.tsx",
        );
        expect(tokens).toContain("Hello world");
        expect(tokens.filter((token) => token.trim() === "")).toEqual([]);
    });

    it("drops a trailing comma before a closing bracket, but not in an array hole", () => {
        expect(
            readFileTokens(
                "call(a, b,);\nconst list = [1, 2,];\nconst holes = [, 1, ,];",
            ),
        ).toEqual(
            readFileTokens(
                "call(a, b);\nconst list = [1, 2];\nconst holes = [, 1, ,];",
            ),
        );
        expect(readFileTokens("const holes = [,];")).toContain(",");
        expect(readFileTokens("type Pair<A, B,> = [A, B];")).toEqual(
            readFileTokens("type Pair<A, B> = [A, B];"),
        );
    });

    it("skips excluded subtrees and reads several nodes in the order given", () => {
        const [first, second] = createInMemorySourceFiles({
            "/repo/src/one.ts": "function one(a: string) { return a; }",
            "/repo/src/two.ts": "type Two = number;",
        });
        if (first === undefined || second === undefined) {
            throw new Error("Two files were created.");
        }
        const one = first.getFunctionOrThrow("one");

        expect(
            readTokens({
                nodes: [one, second.getTypeAliasOrThrow("Two")],
                exclude: [one.getBody(), undefined],
            }),
        ).toEqual([
            "function",
            "one",
            "(",
            "a",
            ":",
            "string",
            ")",
            "type",
            "Two",
            "=",
            "number",
            ";",
        ]);
    });

    it("leaves out a JSX comment", () => {
        const read = (child: string): string[] =>
            readFileTokens(`const a = <p>${child}{b}</p>;`, "/repo/src/a.tsx");
        expect(read("{/* the title */}\n")).toEqual(read(""));
        expect(read("")).toContain("b");
    });
});
