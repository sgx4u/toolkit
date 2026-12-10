import type { SourceFile } from "ts-morph";
import { describe, expect, it } from "vitest";
import { createInMemorySourceFiles } from "../../../test/in-memory-source-files.js";
import { readTypeText } from "./read-type-text.js";

function createSourceFile(text: string): SourceFile {
    const [, subject] = createInMemorySourceFiles({
        "/repo/src/bookmark.ts": "export type Bookmark = { id: string };",
        "/repo/src/subject.ts": text,
    });
    if (subject === undefined) {
        throw new Error("Two files were created.");
    }
    return subject;
}

function readParameterType(text: string): {
    text: string;
    unresolved: boolean;
} {
    const parameter = createSourceFile(text)
        .getFunctionOrThrow("subject")
        .getParameters()[0];
    if (parameter === undefined) {
        throw new Error("The subject has one parameter.");
    }
    return readTypeText({
        type: parameter.getType(),
        enclosingNode: parameter,
        typeNode: parameter.getTypeNode(),
    });
}

describe("readTypeText", () => {
    it("writes a type from another file by its name, without import()", () => {
        const subject = createSourceFile(
            "export function subject() { return [] as import('./bookmark').Bookmark[]; }",
        ).getFunctionOrThrow("subject");
        expect(
            readTypeText({
                type: subject.getReturnType(),
                enclosingNode: subject,
                typeNode: undefined,
            }),
        ).toEqual({ text: "Bookmark[]", unresolved: false });
    });

    it("keeps an `any` that was written as `any`", () => {
        expect(
            readParameterType("export function subject(value: any) {}"),
        ).toEqual({
            text: "any",
            unresolved: false,
        });
    });

    it("flags a type from a missing package and keeps its written name", () => {
        expect(
            readParameterType(
                'import type { Missing } from "not-installed";\nexport function subject(value: Missing) {}',
            ),
        ).toEqual({ text: "Missing", unresolved: true });
    });

    it("flags an untyped parameter as an unresolved any", () => {
        expect(
            readParameterType(
                "// @ts-nocheck\nexport function subject(value) {}",
            ),
        ).toEqual({ text: "any", unresolved: true });
    });
});
