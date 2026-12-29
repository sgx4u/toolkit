import { ts } from "ts-morph";
import type { Node } from "ts-morph";
import { formatTypeText } from "../format-type-text/format-type-text.js";
import { readSourceText } from "../read-source-text/read-source-text.js";

/** What a function in the text becomes. */
const FUNCTION_PLACEHOLDER = "(…) => …";

/** What a class expression in the text becomes. */
const CLASS_PLACEHOLDER = "class { … }";

/**
 * A node's text as one readable line with every function and class expression
 * inside it replaced by a placeholder, so a decorator argument or a module
 * entry never carries code into the facts.
 */
export function formatWithoutFunctions(node: Node): string {
    return formatTypeText(readSourceText(node, readPlaceholder));
}

/**
 * What stands for a function or class in the text; `undefined` for other nodes.
 */
function readPlaceholder(node: ts.Node): string | undefined {
    if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) {
        return FUNCTION_PLACEHOLDER;
    }
    if (ts.isClassExpression(node)) {
        return CLASS_PLACEHOLDER;
    }
    if (
        (ts.isMethodDeclaration(node) ||
            ts.isGetAccessorDeclaration(node) ||
            ts.isSetAccessorDeclaration(node)) &&
        ts.isObjectLiteralExpression(node.parent)
    ) {
        const keyword = ts.isGetAccessorDeclaration(node)
            ? "get "
            : ts.isSetAccessorDeclaration(node)
              ? "set "
              : "";
        return `${keyword}${node.name.getText()}(…) { … }`;
    }

    return undefined;
}
