import { SyntaxKind } from "ts-morph";
import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../test/in-memory-source-files.js";
import { readConstValue } from "./read-const-value.js";

describe("readConstValue", () => {
    it.each([
        ['const a = "x"; const b = a; use(a);', '"x"'],
        ['const a = ["x"] as const; use((a));', '["x"]'],
        ['let a = "x"; use(a);', "a"],
        ["use(missing);", "missing"],
    ])("reads the value behind the name in %s", (text, value) => {
        const [argument] = createInMemorySourceFile(text)
            .getFirstDescendantByKindOrThrow(SyntaxKind.CallExpression)
            .getArguments();

        expect(readConstValue(argument as never).getText()).toBe(value);
    });
});
