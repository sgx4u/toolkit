import { Node, SymbolFlags, SyntaxKind, ts } from "ts-morph";
import type {
    CallExpression,
    ExportDeclaration,
    ImportDeclaration,
    ImportEqualsDeclaration,
    ImportTypeNode,
    SourceFile,
} from "ts-morph";
import type { EdgeFactType } from "../extract-file-facts/extract-file-facts.type.js";
import { toMappedFilePath } from "../to-mapped-file-path/to-mapped-file-path.js";

/**
 * Reads a file's `imports` and `reexports` edges to other files on the map,
 * `import("…")` of a written path included, as a value or as a type, and so are
 * `import x = require("…")` and, in a JavaScript file, `require("…")`. A
 * `require` inside a function is `dynamic`, as `import()` is. An import
 * or re-export is type-only when the whole statement says so, as `import type`
 * does. With `verbatimModuleSyntax` off, it also is when every name it brings
 * in is a type, or says `type`, because TypeScript then erases it.
 */
export function extractImportEdges(options: {
    root: string;
    sourceFile: SourceFile;
    filePath: string;
    sourcePaths?: ReadonlySet<string> | undefined;
}): EdgeFactType[] {
    const { root, sourceFile, filePath, sourcePaths } = options;
    const edges: EdgeFactType[] = [];
    const isVerbatim =
        sourceFile.getProject().compilerOptions.get().verbatimModuleSyntax ===
        true;

    const addEdge = (
        target: SourceFile | undefined,
        rel: "imports" | "reexports",
        flag?: "typeOnly" | "dynamic",
    ): void => {
        const to =
            target === undefined
                ? undefined
                : toMappedFilePath({ root, sourceFile: target, sourcePaths });
        if (to === undefined || to === filePath) {
            return;
        }

        const edge: EdgeFactType = { from: filePath, to, rel };
        if (flag !== undefined) {
            edge[flag] = true;
        }

        edges.push(edge);
    };

    for (const declaration of sourceFile.getImportDeclarations()) {
        addEdge(
            declaration.getModuleSpecifierSourceFile(),
            "imports",
            isTypeOnlyImport(declaration, isVerbatim) ? "typeOnly" : undefined,
        );
    }
    for (const declaration of sourceFile.getDescendantsOfKind(
        SyntaxKind.ImportEqualsDeclaration,
    )) {
        addEdge(
            findImportEqualsTarget(declaration),
            "imports",
            declaration.isTypeOnly() ||
                (!isVerbatim && isTypeName(declaration.getNameNode()))
                ? "typeOnly"
                : undefined,
        );
    }
    for (const declaration of sourceFile.getExportDeclarations()) {
        if (declaration.hasModuleSpecifier()) {
            addEdge(
                declaration.getModuleSpecifierSourceFile(),
                "reexports",
                isTypeOnlyExport(declaration, isVerbatim)
                    ? "typeOnly"
                    : undefined,
            );
        }
    }
    for (const call of sourceFile.getDescendantsOfKind(
        SyntaxKind.CallExpression,
    )) {
        addEdge(findDynamicImportTarget(call), "imports", "dynamic");
        addEdge(
            findRequireTarget(call),
            "imports",
            call.getFirstAncestor((ancestor) =>
                ts.isFunctionLike(ancestor.compilerNode),
            ) === undefined
                ? undefined
                : "dynamic",
        );
    }
    for (const type of sourceFile.getDescendantsOfKind(SyntaxKind.ImportType)) {
        addEdge(findImportTypeTarget(type), "imports", "typeOnly");
    }

    return edges;
}

/** Whether TypeScript erases an import, so the other file is never loaded. */
function isTypeOnlyImport(
    declaration: ImportDeclaration,
    isVerbatim: boolean,
): boolean {
    // Verbatim output keeps `import {} from "…"` for `{ type Name }`.
    if (declaration.isTypeOnly() || isVerbatim) {
        return declaration.isTypeOnly();
    }

    const defaultImport = declaration.getDefaultImport();
    const names = declaration.getNamedImports();

    return (
        declaration.getNamespaceImport() === undefined &&
        (defaultImport !== undefined || names.length > 0) &&
        (defaultImport === undefined || isTypeName(defaultImport)) &&
        names.every(
            (name) => name.isTypeOnly() || isTypeName(name.getNameNode()),
        )
    );
}

/** The file an `import x = require("…")` loads. */
function findImportEqualsTarget(
    declaration: ImportEqualsDeclaration,
): SourceFile | undefined {
    const reference = declaration.getModuleReference();

    return Node.isExternalModuleReference(reference)
        ? findModuleFile(reference.getExpression())
        : undefined;
}

/** Whether TypeScript erases a re-export, so the other file is never loaded. */
function isTypeOnlyExport(
    declaration: ExportDeclaration,
    isVerbatim: boolean,
): boolean {
    if (declaration.isTypeOnly() || isVerbatim) {
        return declaration.isTypeOnly();
    }

    const names = declaration.getNamedExports();

    return (
        declaration.getNamespaceExport() === undefined &&
        names.length > 0 &&
        names.every(
            (name) => name.isTypeOnly() || isTypeName(name.getNameNode()),
        )
    );
}

/** Whether an imported or re-exported name stands for a type and no value. */
function isTypeName(name: Node): boolean {
    const symbol = name.getSymbol();
    const target = symbol?.getAliasedSymbol() ?? symbol;

    // A name that resolves to nothing has no declaration, so it may be a value.
    return (
        target !== undefined &&
        target.getDeclarations().length > 0 &&
        (target.getFlags() & SymbolFlags.Value) === 0
    );
}

/**
 * The file an `import("…")` loads; `undefined` for any other call, and for a
 * path that is not written as one string.
 */
function findDynamicImportTarget(call: CallExpression): SourceFile | undefined {
    return call.getExpression().getKind() === SyntaxKind.ImportKeyword
        ? findModuleFile(call.getArguments()[0])
        : undefined;
}

/**
 * The file a `require("…")` loads. TypeScript resolves the path only in a
 * JavaScript file, where `require` is the module loader.
 */
function findRequireTarget(call: CallExpression): SourceFile | undefined {
    return call.getExpression().getText() === "require"
        ? findModuleFile(call.getArguments()[0])
        : undefined;
}

/** The file a type written as `import("…").Name` comes from. */
function findImportTypeTarget(type: ImportTypeNode): SourceFile | undefined {
    const argument = type.getArgument();
    if (!Node.isLiteralTypeNode(argument)) {
        return undefined;
    }

    const declaration = argument.getLiteral().getSymbol()?.getDeclarations()[0];

    return Node.isSourceFile(declaration) ? declaration : undefined;
}

/** The source file a module path written as one string stands for. */
function findModuleFile(specifier: Node | undefined): SourceFile | undefined {
    if (!Node.isStringLiteral(specifier)) {
        return undefined;
    }

    const declaration = specifier.getSymbol()?.getDeclarations()[0];

    return Node.isSourceFile(declaration) ? declaration : undefined;
}
