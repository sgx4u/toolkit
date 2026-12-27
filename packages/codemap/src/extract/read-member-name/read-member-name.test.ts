import { Node } from "ts-morph";
import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../test/in-memory-source-files.js";
import { readMemberName } from "./read-member-name.js";

function readNames(classBody: string): string[] {
    return createInMemorySourceFile(
        `const K = "k";\nclass A {\n${classBody}\n}`,
    )
        .getClassOrThrow("A")
        .getMembers()
        .filter(
            (member) =>
                Node.isMethodDeclaration(member) ||
                Node.isGetAccessorDeclaration(member) ||
                Node.isSetAccessorDeclaration(member),
        )
        .map((member) => readMemberName(member));
}

describe("readMemberName", () => {
    it("gives a plain name as written", () => {
        expect(readNames('run(): void {}\nget "a-b"() { return 1; }')).toEqual([
            "run",
            '"a-b"',
        ]);
    });

    it("drops comments and whitespace from a computed name", () => {
        expect(
            readNames(
                "[/* secret */ K](): void {}\nstatic [ Symbol . iterator // note\n](): void {}\nget [`t` /* y */]() { return 1; }",
            ),
        ).toEqual(["[K]", "[Symbol.iterator]", "[`t`]"]);
    });

    it("keeps one space between two word tokens", () => {
        expect(readNames('[typeof K === "string" ? 1 : 2](): void {}')).toEqual(
            ['[typeof K==="string"?1:2]'],
        );
    });
});
