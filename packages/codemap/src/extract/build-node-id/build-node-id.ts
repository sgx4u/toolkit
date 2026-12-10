import { Node } from "ts-morph";
import { toRepoPath } from "../to-repo-path/to-repo-path.js";

/**
 * Builds the node id of a declaration: `<repo path>#<Decl.path>`, or `undefined` when it has no id.
 *
 * `Decl.path` is the declaration's name, `default` for the file's default
 * export, and `<Class>.<member>` for a method, accessor or constructor
 * (`<Class>.constructor`). An overload signature gets the id of its
 * implementation. A declaration outside the repository root, such as one
 * in `node_modules`, and a node that is not a declaration have no id.
 *
 * @param options - The absolute repository root and the declaration node.
 * @returns The node id, or `undefined`.
 * @example
 * buildNodeId({ root, node: searchMethod }); // "src/search/search.ts#SearchIndex.search"
 */
export function buildNodeId(options: {
    root: string;
    node: Node;
}): string | undefined {
    const { root, node } = options;
    const declarationPath = readDeclarationPath(node);
    if (declarationPath === undefined) {
        return undefined;
    }
    const filePath = toRepoPath({
        root,
        filePath: node.getSourceFile().getFilePath(),
    });
    if (
        filePath === undefined ||
        filePath.split("/").includes("node_modules")
    ) {
        return undefined;
    }
    return `${filePath}#${declarationPath}`;
}

function readDeclarationPath(node: Node): string | undefined {
    if (
        Node.isFunctionDeclaration(node) ||
        Node.isClassDeclaration(node) ||
        Node.isInterfaceDeclaration(node) ||
        Node.isTypeAliasDeclaration(node) ||
        Node.isEnumDeclaration(node) ||
        Node.isVariableDeclaration(node)
    ) {
        return isDefaultExport(node) ? "default" : node.getName();
    }
    if (Node.isExportAssignment(node)) {
        return node.isExportEquals() ? undefined : "default";
    }
    if (
        Node.isMethodDeclaration(node) ||
        Node.isGetAccessorDeclaration(node) ||
        Node.isSetAccessorDeclaration(node) ||
        Node.isConstructorDeclaration(node)
    ) {
        const owner = node.getParent();
        const ownerPath = Node.isClassDeclaration(owner)
            ? readDeclarationPath(owner)
            : undefined;
        const memberName = Node.isConstructorDeclaration(node)
            ? "constructor"
            : node.getName();
        return ownerPath === undefined
            ? undefined
            : `${ownerPath}.${memberName}`;
    }
    return undefined;
}

/**
 * Whether the node is what its file exports as default, written either as
 * `export default function …` or as `export default <name>;`.
 */
function isDefaultExport(node: Node): boolean {
    const defaultSymbol = node.getSourceFile().getDefaultExportSymbol();
    const symbol = node.getSymbol();
    if (defaultSymbol === undefined || symbol === undefined) {
        return false;
    }
    const target = defaultSymbol.getAliasedSymbol() ?? defaultSymbol;
    return target.compilerSymbol === symbol.compilerSymbol;
}
