import type {
    ExportDeclaration,
    ImportDeclaration,
    SourceFile,
} from "ts-morph";
import type { EdgeFactType } from "../extract-file-facts/extract-file-facts.type.js";
import { toMappedFilePath } from "../to-mapped-file-path/to-mapped-file-path.js";

/**
 * Reads a file's `imports` and `reexports` edges to other files on the map.
 *
 * Each `import … from` gives an `imports` edge and each `export … from` a
 * `reexports` edge, from this file to the file the specifier resolves to,
 * so importing a barrel points at the barrel. A specifier that resolves to
 * a package, a `.d.ts` file, a file off the map, or nothing gives no edge.
 * An edge is `typeOnly` when the statement imports or exports types only.
 * Duplicates are left for `sortEdges` to merge.
 *
 * @param options - The absolute root, the file and its repository path, and optionally every listed source path.
 * @returns The edges, in source order.
 */
export function extractImportEdges(options: {
    root: string;
    sourceFile: SourceFile;
    filePath: string;
    sourcePaths?: ReadonlySet<string> | undefined;
}): EdgeFactType[] {
    const { root, sourceFile, filePath, sourcePaths } = options;
    const edges: EdgeFactType[] = [];
    const addEdge = (
        declaration: ImportDeclaration | ExportDeclaration,
        rel: "imports" | "reexports",
        typeOnly: boolean,
    ): void => {
        const target = declaration.getModuleSpecifierSourceFile();
        const to =
            target === undefined
                ? undefined
                : toMappedFilePath({ root, sourceFile: target, sourcePaths });
        if (to === undefined || to === filePath) {
            return;
        }
        const edge: EdgeFactType = { from: filePath, to, rel };
        if (typeOnly) {
            edge.typeOnly = true;
        }
        edges.push(edge);
    };
    for (const declaration of sourceFile.getImportDeclarations()) {
        addEdge(declaration, "imports", isTypeOnlyImport(declaration));
    }
    for (const declaration of sourceFile.getExportDeclarations()) {
        if (declaration.hasModuleSpecifier()) {
            addEdge(declaration, "reexports", isTypeOnlyExport(declaration));
        }
    }
    return edges;
}

function isTypeOnlyImport(declaration: ImportDeclaration): boolean {
    if (declaration.isTypeOnly()) {
        return true;
    }
    const namedImports = declaration.getNamedImports();
    return (
        declaration.getDefaultImport() === undefined &&
        declaration.getNamespaceImport() === undefined &&
        namedImports.length > 0 &&
        namedImports.every((namedImport) => namedImport.isTypeOnly())
    );
}

function isTypeOnlyExport(declaration: ExportDeclaration): boolean {
    if (declaration.isTypeOnly()) {
        return true;
    }
    const namedExports = declaration.getNamedExports();
    return (
        declaration.getNamespaceExport() === undefined &&
        namedExports.length > 0 &&
        namedExports.every((namedExport) => namedExport.isTypeOnly())
    );
}
