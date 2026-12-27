import { Node } from "ts-morph";
import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../../test/in-memory-source-files.js";
import type { FunctionLikeType } from "../react.type.js";
import { detectReactKind } from "./detect-react-kind.js";

function kindOf(
    text: string,
    filePath = "/repo/src/subject.tsx",
): ReturnType<typeof detectReactKind> {
    const sourceFile = createInMemorySourceFile(text, filePath);
    const fn = sourceFile
        .getDescendants()
        .find(
            (node): node is FunctionLikeType =>
                Node.isFunctionDeclaration(node) ||
                Node.isArrowFunction(node) ||
                Node.isFunctionExpression(node),
        );
    const name =
        sourceFile.getFunctions()[0]?.getName() ??
        sourceFile.getVariableDeclarations()[0]?.getName();
    if (fn === undefined) {
        throw new Error("The subject has a function.");
    }
    return detectReactKind({
        name,
        fn,
        isJsxFile: filePath.endsWith("x"),
    });
}

describe("detectReactKind", () => {
    it("makes a PascalCase function in a .tsx file that returns JSX a component", () => {
        expect(kindOf("export function Card() { return <div />; }")).toBe(
            "react-component",
        );
        expect(kindOf("export const Card = () => <></>;")).toBe(
            "react-component",
        );
        expect(
            kindOf(
                "export function Card(on: boolean) { if (on) { return (<p>on</p>); } return null; }",
            ),
        ).toBe("react-component");
    });

    it("gives no kind when only a nested function returns JSX, or nothing does", () => {
        expect(
            kindOf(
                "export function Card() { const render = () => <p />; return render; }",
            ),
        ).toBeUndefined();
        expect(
            kindOf("export function Card(): number { return 1; }"),
        ).toBeUndefined();
        expect(kindOf("export declare function Card(): null;")).toBeUndefined();
    });

    it("needs a PascalCase name and a .tsx or .jsx file for a component", () => {
        expect(
            kindOf("export function card() { return <div />; }"),
        ).toBeUndefined();
        expect(
            kindOf(
                "export function Card(): unknown { return null; }",
                "/repo/src/subject.ts",
            ),
        ).toBeUndefined();
        expect(
            kindOf("export default function () { return <div />; }"),
        ).toBeUndefined();
    });

    it("makes a function named use plus a capital letter a hook, in any file, and not use plus a digit", () => {
        expect(
            kindOf(
                "export function useCount(): number { return 1; }",
                "/repo/src/subject.ts",
            ),
        ).toBe("hook");
        expect(kindOf("export const use3d = (): number => 3;")).toBeUndefined();
        expect(
            kindOf("export const use2FA = (): number => 3;"),
        ).toBeUndefined();
        expect(
            kindOf(
                "export function user(): number { return 1; }",
                "/repo/src/subject.ts",
            ),
        ).toBeUndefined();
    });
});

describe("detectReactKind with JSX held in a variable", () => {
    it.each([
        "export function Subject() { const body = <div/>; return body; }",
        "export function Subject(on: boolean) { const body = on ? <div/> : null; return (body); }",
        "export function Subject(on: boolean) { let body = null; if (on) { body = <div/>; } return body; }",
    ])("finds a component in %s", (text) => {
        expect(kindOf(text)).toBe("react-component");
    });

    it.each([
        "export function Subject() { const icon = <div/>; const size = 1; return size; }",
        "const body = <div/>; export function Subject() { return body; }",
    ])("leaves a function that returns no JSX of its own: %s", (text) => {
        expect(kindOf(text)).toBeUndefined();
    });
});
