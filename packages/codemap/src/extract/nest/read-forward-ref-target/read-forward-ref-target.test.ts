import { Node } from "ts-morph";
import { describe, expect, it } from "vitest";
import { createInMemorySourceFiles } from "../../../../test/in-memory-source-files.js";
import { readForwardRefTarget } from "./read-forward-ref-target.js";

function targetOf(expression: string): string | undefined {
    const subject = createInMemorySourceFiles({
        "/repo/src/parts.ts": "export class PartsModule {}\n",
        "/repo/src/subject.ts": [
            'import * as nest from "@nestjs/common";',
            'import { forwardRef as ref } from "@nestjs/common";',
            'import { PartsModule } from "./parts";',
            `export const subject = ${expression};`,
        ].join("\n"),
    }).at(-1);
    const initializer = subject
        ?.getVariableDeclarationOrThrow("subject")
        .getInitializer();
    return readForwardRefTarget({ root: "/repo", expression: initializer });
}

describe("readForwardRefTarget", () => {
    it("reads the class a Nest forwardRef names, renamed or through a namespace", () => {
        expect(targetOf("ref(() => PartsModule)")).toBe(
            "src/parts.ts#PartsModule",
        );
        expect(targetOf("nest.forwardRef(() => ((PartsModule)))")).toBe(
            "src/parts.ts#PartsModule",
        );
    });

    it("gives undefined for anything that is not a plain Nest forwardRef to a mapped class", () => {
        for (const expression of [
            "PartsModule",
            "ref()",
            "ref(() => { return PartsModule; })",
            "ref(() => PartsModule.name)",
            "ref(PartsModule)",
            "ref(() => Missing)",
        ]) {
            expect(targetOf(expression)).toBeUndefined();
        }

        expect(
            readForwardRefTarget({ root: "/repo", expression: undefined }),
        ).toBeUndefined();
    });

    it("ignores a node that is not an expression", () => {
        const [subject] = createInMemorySourceFiles({
            "/repo/src/subject.ts": "export class Subject {}\n",
        });
        const node = subject?.getFirstDescendant(Node.isClassDeclaration);
        expect(
            readForwardRefTarget({ root: "/repo", expression: node }),
        ).toBeUndefined();
    });
});
