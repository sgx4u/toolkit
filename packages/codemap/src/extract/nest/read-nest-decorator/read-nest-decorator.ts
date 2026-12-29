import { Node } from "ts-morph";
import type { Decorator, ImportDeclaration } from "ts-morph";

/** Where NestJS decorators come from. */
const NEST_MODULE_SPECIFIER = "@nestjs/common";

/**
 * The NestJS name of a decorator, such as `Controller`, when it is imported
 * from `@nestjs/common`; otherwise `undefined`.
 */
export function readNestDecoratorName(
    decorator: Decorator,
): string | undefined {
    const expression = decorator.getExpression();

    return readNestImportName(
        Node.isCallExpression(expression)
            ? expression.getExpression()
            : expression,
    );
}

/**
 * The `@nestjs/common` export an expression names, such as `forwardRef` for
 * `forwardRef` or `nest.forwardRef`, when it is imported from there; otherwise
 * `undefined`.
 */
export function readNestImportName(expression: Node): string | undefined {
    if (Node.isIdentifier(expression)) {
        const declaration = expression.getSymbol()?.getDeclarations()[0];
        return Node.isImportSpecifier(declaration) &&
            isNestImport(declaration.getImportDeclaration())
            ? declaration.getName()
            : undefined;
    }
    if (Node.isPropertyAccessExpression(expression)) {
        const namespace = expression.getExpression();
        const declaration = Node.isIdentifier(namespace)
            ? namespace.getSymbol()?.getDeclarations()[0]
            : undefined;
        const importDeclaration = Node.isNamespaceImport(declaration)
            ? declaration.getFirstAncestor(Node.isImportDeclaration)
            : undefined;
        return importDeclaration !== undefined &&
            isNestImport(importDeclaration)
            ? expression.getName()
            : undefined;
    }

    return undefined;
}

/** Whether an import is from `@nestjs/common`. */
function isNestImport(declaration: ImportDeclaration): boolean {
    return declaration.getModuleSpecifierValue() === NEST_MODULE_SPECIFIER;
}
