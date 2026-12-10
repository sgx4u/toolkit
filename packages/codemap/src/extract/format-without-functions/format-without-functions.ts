import { Node } from "ts-morph";
import { formatTypeText } from "../format-type-text/format-type-text.js";

/** What a function in the text becomes. */
const FUNCTION_PLACEHOLDER = "(…) => …";

/** What a class expression in the text becomes. */
const CLASS_PLACEHOLDER = "class { … }";

/**
 * A node's text as one readable line with every function and class
 * expression inside it replaced by a placeholder, so a decorator argument
 * or a module entry never carries code into the facts.
 *
 * Arrow functions and function expressions become `(…) => …`, a method or
 * accessor of an object literal keeps its name (`useFactory(…) { … }`), and
 * a class expression becomes `class { … }`. Everything else (strings,
 * numbers, names, objects and arrays) is kept. Whitespace is collapsed and
 * long text cut at 160 characters, as for type text.
 *
 * @param node - A decorator, or an expression such as a module entry.
 * @returns The text without functions.
 * @example
 * // For the decorator @Transform(({ value }) => value.trim()):
 * formatWithoutFunctions(decorator); // "@Transform((…) => …)"
 */
export function formatWithoutFunctions(node: Node): string {
    const text = node.getText();
    const start = node.getStart();
    let result = "";
    let copiedUpTo = 0;
    node.forEachDescendant((descendant, traversal) => {
        const placeholder = readPlaceholder(descendant);
        if (placeholder === undefined) {
            return;
        }
        result += text.slice(copiedUpTo, descendant.getStart() - start);
        result += placeholder;
        copiedUpTo = descendant.getEnd() - start;
        traversal.skip();
    });
    return formatTypeText(result + text.slice(copiedUpTo));
}

function readPlaceholder(node: Node): string | undefined {
    if (Node.isArrowFunction(node) || Node.isFunctionExpression(node)) {
        return FUNCTION_PLACEHOLDER;
    }
    if (Node.isClassExpression(node)) {
        return CLASS_PLACEHOLDER;
    }
    if (
        (Node.isMethodDeclaration(node) ||
            Node.isGetAccessorDeclaration(node) ||
            Node.isSetAccessorDeclaration(node)) &&
        Node.isObjectLiteralExpression(node.getParent())
    ) {
        const keyword = Node.isGetAccessorDeclaration(node)
            ? "get "
            : Node.isSetAccessorDeclaration(node)
              ? "set "
              : "";
        return `${keyword}${node.getName()}(…) { … }`;
    }
    return undefined;
}
