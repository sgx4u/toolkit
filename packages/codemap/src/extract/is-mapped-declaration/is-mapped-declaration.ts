import { Node } from "ts-morph";

/**
 * Whether `extractFileFacts` gives this declaration a node: a top-level
 * function, class, interface, type alias, enum, `const` or default export, or a
 * method, constructor or accessor of a top-level class.
 */
export function isMappedDeclaration(declaration: Node): boolean {
    if (
        Node.isFunctionDeclaration(declaration) ||
        Node.isClassDeclaration(declaration) ||
        Node.isInterfaceDeclaration(declaration) ||
        Node.isTypeAliasDeclaration(declaration) ||
        Node.isEnumDeclaration(declaration) ||
        Node.isExportAssignment(declaration)
    ) {
        return Node.isSourceFile(declaration.getParent());
    }
    if (Node.isVariableDeclaration(declaration)) {
        const statement = declaration.getVariableStatement();
        return (
            statement !== undefined &&
            Node.isSourceFile(statement.getParent()) &&
            statement.getDeclarationKind() === "const" &&
            Node.isIdentifier(declaration.getNameNode())
        );
    }
    if (
        Node.isMethodDeclaration(declaration) ||
        Node.isConstructorDeclaration(declaration) ||
        Node.isGetAccessorDeclaration(declaration) ||
        Node.isSetAccessorDeclaration(declaration)
    ) {
        const owner = declaration.getParent();
        return (
            Node.isClassDeclaration(owner) &&
            Node.isSourceFile(owner.getParent())
        );
    }

    return false;
}
