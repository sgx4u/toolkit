import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../../test/in-memory-source-files.js";
import { unwrapComponent } from "./unwrap-component.js";

function unwrapKind(initializer: string): string | undefined {
    const declaration = createInMemorySourceFile(
        [
            "declare function memo<T>(value: T): T;",
            "declare function forwardRef<T>(value: T): T;",
            "declare function wrap<T>(value: T): T;",
            "declare const React: { memo<T>(value: T): T };",
            `export const Subject = ${initializer};`,
        ].join("\n"),
        "/repo/src/subject.tsx",
    ).getVariableDeclarationOrThrow("Subject");
    return unwrapComponent(declaration.getInitializer())?.getKindName();
}

describe("unwrapComponent", () => {
    it("returns an arrow function or function expression itself", () => {
        expect(unwrapKind("() => null")).toBe("ArrowFunction");
        expect(unwrapKind("function Subject() { return null; }")).toBe(
            "FunctionExpression",
        );
    });

    it("reads through memo, React.memo and forwardRef, nested too", () => {
        expect(unwrapKind("memo(() => null)")).toBe("ArrowFunction");
        expect(
            unwrapKind("React.memo(function Subject() { return null; })"),
        ).toBe("FunctionExpression");
        expect(
            unwrapKind("memo(forwardRef((props: {}, ref: unknown) => null))"),
        ).toBe("ArrowFunction");
    });

    it("follows a function named inside the wrapper, and no other name", () => {
        expect(unwrapKind("memo(Impl); function Impl() {}")).toBe(
            "FunctionDeclaration",
        );
        expect(unwrapKind("memo(Subject)")).toBeUndefined();
    });

    it("gives undefined for any other wrapper or value", () => {
        expect(unwrapKind("wrap(() => null)")).toBeUndefined();
        expect(unwrapKind("memo(undefined)")).toBeUndefined();
        expect(unwrapKind("1")).toBeUndefined();
        expect(unwrapKind("(() => memo)()(() => null)")).toBeUndefined();
    });
});
