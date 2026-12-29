import { Node, SyntaxKind } from "ts-morph";
import type { ReturnStatement } from "ts-morph";
import type { ReactKindType } from "../../extract-file-facts/extract-file-facts.type.js";
import type { FunctionLikeType } from "../react.type.js";

/** `use` followed by a capital letter, as React's rules of hooks name a hook. */
const HOOK_NAME = /^use[A-Z]/u;

/** A name that starts with a capital letter, as JSX requires of a component. */
const COMPONENT_NAME = /^[A-Z]/u;

/**
 * The React kind of a named function: `hook` for a function named `use` plus a
 * capital letter, in any file, and `react-component` for a PascalCase function
 * in a `.tsx` or `.jsx` file that returns JSX, written in the `return` or held
 * in a variable of the function that it returns.
 */
export function detectReactKind(options: {
    name: string | undefined;
    fn: FunctionLikeType;
    isJsxFile: boolean;
}): ReactKindType | undefined {
    const { name, fn, isJsxFile } = options;
    if (name === undefined) {
        return undefined;
    }
    if (HOOK_NAME.test(name)) {
        return "hook";
    }

    return isJsxFile && COMPONENT_NAME.test(name) && returnsJsx(fn)
        ? "react-component"
        : undefined;
}

/** Whether the function's own return value (not a nested function's) holds JSX. */
function returnsJsx(fn: FunctionLikeType): boolean {
    const body = fn.getBody();
    if (body === undefined) {
        return false;
    }
    if (!Node.isBlock(body)) {
        return containsJsx(body);
    }

    return body
        .getDescendants()
        .some(
            (node) =>
                Node.isReturnStatement(node) &&
                node.getFirstAncestor(isFunctionLike) === fn &&
                (containsJsx(node) || returnsJsxVariable(node, fn)),
        );
}

/** Whether a `return` names a variable of the function that JSX is put into. */
function returnsJsxVariable(
    statement: ReturnStatement,
    fn: FunctionLikeType,
): boolean {
    let expression = statement.getExpression();
    while (Node.isParenthesizedExpression(expression)) {
        expression = expression.getExpression();
    }

    if (!Node.isIdentifier(expression)) {
        return false;
    }

    const declaration = expression.getSymbol()?.getValueDeclaration();
    if (
        !Node.isVariableDeclaration(declaration) ||
        declaration.getFirstAncestor(isFunctionLike) !== fn
    ) {
        return false;
    }

    const initializer = declaration.getInitializer();
    // A function held in a variable returns its JSX only when called.
    if (initializer !== undefined && isFunctionLike(initializer)) {
        return false;
    }

    return (
        (initializer !== undefined && containsJsx(initializer)) ||
        fn
            .getDescendantsOfKind(SyntaxKind.BinaryExpression)
            .some(
                (assignment) =>
                    assignment.getOperatorToken().getKind() ===
                        SyntaxKind.EqualsToken &&
                    assignment.getLeft().getSymbol() ===
                        declaration.getSymbol() &&
                    containsJsx(assignment.getRight()),
            )
    );
}

/** Whether a node is JSX or has some inside it. */
function containsJsx(node: Node): boolean {
    return (
        isJsx(node) ||
        node.getFirstDescendant((descendant) => isJsx(descendant)) !== undefined
    );
}

/** Whether a node is a JSX element or fragment. */
function isJsx(node: Node): boolean {
    return (
        Node.isJsxElement(node) ||
        Node.isJsxSelfClosingElement(node) ||
        Node.isJsxFragment(node)
    );
}

/** Whether a node is a function, so a `return` inside it is its own. */
function isFunctionLike(node: Node): boolean {
    return (
        Node.isFunctionDeclaration(node) ||
        Node.isFunctionExpression(node) ||
        Node.isArrowFunction(node) ||
        Node.isMethodDeclaration(node) ||
        Node.isGetAccessorDeclaration(node) ||
        Node.isSetAccessorDeclaration(node) ||
        Node.isConstructorDeclaration(node)
    );
}
