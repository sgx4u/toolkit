import { Node, Project, SyntaxKind } from "ts-morph";
import type { SourceFile } from "ts-morph";
import { describe, expect, it } from "vitest";
import { buildNodeId } from "./build-node-id.js";

const root = "/repo";

function createSourceFile(
    text: string,
    filePath = "/repo/src/subject.ts",
): SourceFile {
    const project = new Project({ useInMemoryFileSystem: true });
    return project.createSourceFile(filePath, text);
}

describe("buildNodeId", () => {
    it("names functions, classes, types, enums and constants by their name", () => {
        const sourceFile = createSourceFile(
            [
                "export function toWords() {}",
                "export class SearchIndex {}",
                "export interface Bookmark {}",
                "export type Page = {};",
                "export enum SearchMode { AllWords }",
                "export const DEFAULT_LIMIT = 25;",
            ].join("\n"),
        );
        const ids = [
            sourceFile.getFunctionOrThrow("toWords"),
            sourceFile.getClassOrThrow("SearchIndex"),
            sourceFile.getInterfaceOrThrow("Bookmark"),
            sourceFile.getTypeAliasOrThrow("Page"),
            sourceFile.getEnumOrThrow("SearchMode"),
            sourceFile.getVariableDeclarationOrThrow("DEFAULT_LIMIT"),
        ].map((node) => buildNodeId({ root, node }));
        expect(ids).toEqual([
            "src/subject.ts#toWords",
            "src/subject.ts#SearchIndex",
            "src/subject.ts#Bookmark",
            "src/subject.ts#Page",
            "src/subject.ts#SearchMode",
            "src/subject.ts#DEFAULT_LIMIT",
        ]);
    });

    it("names a default-exported declaration `default`", () => {
        for (const text of [
            "export default function Page() {}",
            "export default class Page {}",
            "export default interface Page {}",
            "function Page() {}\nexport default Page;",
        ]) {
            const declaration = createSourceFile(text)
                .getStatements()
                .find(
                    (statement) =>
                        Node.isFunctionDeclaration(statement) ||
                        Node.isClassDeclaration(statement) ||
                        Node.isInterfaceDeclaration(statement),
                );
            if (declaration === undefined) {
                throw new Error(`No declaration in: ${text}`);
            }
            expect(buildNodeId({ root, node: declaration })).toBe(
                "src/subject.ts#default",
            );
        }
    });

    it("names a constant `default` when it is the default export, and by name in a loop", () => {
        const sourceFile = createSourceFile(
            "const Page = () => 1;\nexport default Page;\nfor (const item of []) {}",
        );
        expect(
            buildNodeId({
                root,
                node: sourceFile.getVariableDeclarationOrThrow("Page"),
            }),
        ).toBe("src/subject.ts#default");
        const loopVariable = sourceFile
            .getDescendantsOfKind(SyntaxKind.VariableDeclaration)
            .find((declaration) => declaration.getName() === "item");
        expect(loopVariable && buildNodeId({ root, node: loopVariable })).toBe(
            "src/subject.ts#item",
        );
    });

    it("names `export default <expression>` `default`, and `export =` nothing", () => {
        const defaultExport = createSourceFile(
            "export default () => 1;",
        ).getExportAssignmentOrThrow(() => true);
        expect(buildNodeId({ root, node: defaultExport })).toBe(
            "src/subject.ts#default",
        );
        const exportEquals = createSourceFile(
            "export = 1;",
        ).getExportAssignmentOrThrow(() => true);
        expect(buildNodeId({ root, node: exportEquals })).toBeUndefined();
    });

    it("names class members `<Class>.<member>`, and the constructor `<Class>.constructor`", () => {
        const searchIndex = createSourceFile(
            [
                "export class SearchIndex {",
                "    constructor() {}",
                "    get size() { return 0; }",
                "    set size(value: number) {}",
                "    search() {}",
                "}",
                "export default class { reset() {} }",
            ].join("\n"),
        ).getClassOrThrow("SearchIndex");
        expect(
            [
                searchIndex.getConstructors()[0],
                searchIndex.getGetAccessorOrThrow("size"),
                searchIndex.getSetAccessorOrThrow("size"),
                searchIndex.getMethodOrThrow("search"),
            ].map((node) => node && buildNodeId({ root, node })),
        ).toEqual([
            "src/subject.ts#SearchIndex.constructor",
            "src/subject.ts#SearchIndex.size",
            "src/subject.ts#SearchIndex.size",
            "src/subject.ts#SearchIndex.search",
        ]);
    });

    it("names a member of a default-exported class `default.<member>`", () => {
        const reset = createSourceFile(
            "export default class { reset() {} }",
        ).getFirstDescendantByKindOrThrow(SyntaxKind.MethodDeclaration);
        expect(buildNodeId({ root, node: reset })).toBe(
            "src/subject.ts#default.reset",
        );
    });

    it("gives no id to a member of a class expression or an object literal", () => {
        const sourceFile = createSourceFile(
            "export const Mixin = class { run() {} };\nexport const api = { call() {} };",
        );
        const methods = sourceFile.getDescendantsOfKind(
            SyntaxKind.MethodDeclaration,
        );
        expect(methods).toHaveLength(2);
        for (const method of methods) {
            expect(buildNodeId({ root, node: method })).toBeUndefined();
        }
    });

    it("gives no id to a node that is not a declaration", () => {
        const statement =
            createSourceFile("console.log(1);").getStatements()[0];
        expect(
            statement && buildNodeId({ root, node: statement }),
        ).toBeUndefined();
    });

    it("gives no id outside the root or inside node_modules", () => {
        const outside = createSourceFile(
            "export function shared() {}",
            "/elsewhere/shared.ts",
        ).getFunctionOrThrow("shared");
        expect(buildNodeId({ root, node: outside })).toBeUndefined();
        const dependency = createSourceFile(
            "export function shared() {}",
            "/repo/node_modules/shared/index.ts",
        ).getFunctionOrThrow("shared");
        expect(buildNodeId({ root, node: dependency })).toBeUndefined();
    });
});
