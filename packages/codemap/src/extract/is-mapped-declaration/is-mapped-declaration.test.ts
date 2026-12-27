import { Node } from "ts-morph";
import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../test/in-memory-source-files.js";
import { isMappedDeclaration } from "./is-mapped-declaration.js";

describe("isMappedDeclaration", () => {
    it("is true for the top-level declarations extractFileFacts gives a node, and false for the rest", () => {
        const sourceFile = createInMemorySourceFile(
            [
                "export function topFunction(): void {",
                "    function nestedFunction(): void {}",
                "    void nestedFunction;",
                "}",
                "export class TopClass {",
                "    constructor() {}",
                "    method(): void {}",
                "    get value(): number { return 1; }",
                "    set value(next: number) { void next; }",
                "    property = 1;",
                "}",
                "export const topConst = 1, [destructured] = [2];",
                "export let topLet = 1;",
                "export default topConst;",
                "export interface TopInterface {}",
                "export type TopType = string;",
                "export enum TopEnum { A }",
                "export function typed(): void { interface Inner {} type Local = string; enum Scoped { B } }",
                "const holder = { method(): void {} };",
                "export function outer(): void { class Inner { method(): void {} } void Inner; }",
            ].join("\n"),
        );
        const mapped = sourceFile
            .getDescendants()
            .filter(
                (node) =>
                    (Node.isFunctionDeclaration(node) ||
                        Node.isClassDeclaration(node) ||
                        Node.isExportAssignment(node) ||
                        Node.isVariableDeclaration(node) ||
                        Node.isMethodDeclaration(node) ||
                        Node.isConstructorDeclaration(node) ||
                        Node.isGetAccessorDeclaration(node) ||
                        Node.isSetAccessorDeclaration(node) ||
                        Node.isPropertyDeclaration(node) ||
                        Node.isInterfaceDeclaration(node) ||
                        Node.isTypeAliasDeclaration(node) ||
                        Node.isEnumDeclaration(node)) &&
                    isMappedDeclaration(node),
            )
            .map(
                (node) =>
                    `${node.getKindName()} line ${node.getStartLineNumber()}`,
            );

        expect(mapped).toEqual([
            "FunctionDeclaration line 1",
            "ClassDeclaration line 5",
            "Constructor line 6",
            "MethodDeclaration line 7",
            "GetAccessor line 8",
            "SetAccessor line 9",
            "VariableDeclaration line 12",
            "ExportAssignment line 14",
            "InterfaceDeclaration line 15",
            "TypeAliasDeclaration line 16",
            "EnumDeclaration line 17",
            "FunctionDeclaration line 18",
            "VariableDeclaration line 19",
            "FunctionDeclaration line 20",
        ]);
    });
});
