import { Node } from "ts-morph";
import type { Decorator, ImportDeclaration } from "ts-morph";
import { formatWithoutFunctions } from "../../format-without-functions/format-without-functions.js";

/** Where NestJS decorators come from. */
const NEST_MODULE_SPECIFIER = "@nestjs/common";

/**
 * The NestJS name of a decorator, such as `Controller`, when it is imported
 * from `@nestjs/common`; otherwise `undefined`.
 *
 * Detection is by import source, not by name alone, so a project's own
 * `Controller` decorator never counts as Nest. A renamed import
 * (`import { Get as Read }`) gives the original name, and a namespace import
 * (`@nest.Get()`) works too. A decorator re-exported through a local file
 * is not followed.
 *
 * @param decorator - Any decorator.
 * @returns The `@nestjs/common` export name, or `undefined`.
 */
export function readNestDecoratorName(
    decorator: Decorator,
): string | undefined {
    let expression = decorator.getExpression();
    if (Node.isCallExpression(expression)) {
        expression = expression.getExpression();
    }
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

/**
 * A decorator as one line of readable text, such as `@Param("id")`, with
 * any function in its arguments replaced by `(…) => …` (see
 * `formatWithoutFunctions`), whitespace collapsed and long text cut at 160
 * characters.
 *
 * @param decorator - Any decorator.
 * @returns The decorator text.
 */
export function formatDecorator(decorator: Decorator): string {
    return formatWithoutFunctions(decorator);
}

function isNestImport(declaration: ImportDeclaration): boolean {
    return declaration.getModuleSpecifierValue() === NEST_MODULE_SPECIFIER;
}
