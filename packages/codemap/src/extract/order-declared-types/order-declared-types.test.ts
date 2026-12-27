import { Project, ts } from "ts-morph";
import { describe, expect, it } from "vitest";
import { orderDeclaredTypes } from "./order-declared-types.js";

/** The order of a returned union, which follows the types' numbers. */
function readUnion(isOrdered: boolean): string {
    const project = new Project({
        useInMemoryFileSystem: true,
        compilerOptions: { strict: true, lib: ["lib.es2022.d.ts"] },
    });
    project.createSourceFile(
        "/repo/a.ts",
        "export class First {}\nexport class Second { n = 1 }\nexport type Both = Second | First;",
    );
    const subject = project.createSourceFile(
        "/repo/b.ts",
        'import type { First, Second } from "./a";\nexport declare const value: Second | First;',
    );
    if (isOrdered) {
        orderDeclaredTypes(project);
    }
    return subject
        .getVariableDeclarationOrThrow("value")
        .getType()
        .getText(undefined, ts.TypeFormatFlags.NoTruncation)
        .replace(/import\("[^"]*"\)\./g, "");
}

describe("orderDeclaredTypes", () => {
    it("numbers classes in the order of their declarations, not of their first use", () => {
        expect(readUnion(true)).toBe("First | Second");
        expect(readUnion(false)).toBe("Second | First");
    });
});
