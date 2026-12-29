import { Node } from "ts-morph";
import type { ClassDeclaration } from "ts-morph";
import { isInNodeModules } from "../../utils/is-in-node-modules.util.js";
import { readMemberName } from "../read-member-name/read-member-name.js";
import { toRepoPath } from "../to-repo-path/to-repo-path.js";

/**
 * Builds the node id of a declaration: `<repo path>#<Decl.path>`, or
 * `undefined` when it has no id.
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
    if (filePath === undefined || isInNodeModules(filePath)) {
        return undefined;
    }

    return `${filePath}#${declarationPath}`;
}

/**
 * The part of the id after `#`, or `undefined` when the declaration has none.
 */
function readDeclarationPath(node: Node): string | undefined {
    if (
        Node.isFunctionDeclaration(node) ||
        Node.isClassDeclaration(node) ||
        Node.isInterfaceDeclaration(node) ||
        Node.isTypeAliasDeclaration(node) ||
        Node.isEnumDeclaration(node) ||
        Node.isVariableDeclaration(node) ||
        Node.isBindingElement(node)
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
            : readMemberName(node);

        if (ownerPath === undefined) {
            return undefined;
        }

        const needsStatic =
            !Node.isConstructorDeclaration(node) &&
            node.isStatic() &&
            hasInstanceMember(owner as ClassDeclaration, memberName);
        return `${ownerPath}.${needsStatic ? "static." : ""}${memberName}`;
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

/** Whether the class has a constructor, method or accessor named `name` that is not static. */
function hasInstanceMember(owner: ClassDeclaration, name: string): boolean {
    return owner.getMembers().some((member) => {
        if (Node.isConstructorDeclaration(member)) {
            return name === "constructor";
        }

        return (
            (Node.isMethodDeclaration(member) ||
                Node.isGetAccessorDeclaration(member) ||
                Node.isSetAccessorDeclaration(member)) &&
            !member.isStatic() &&
            readMemberName(member) === name
        );
    });
}
