import { Node } from "ts-morph";
import type { ReactKindType } from "../../extract-file-facts/extract-file-facts.type.js";
import type { FunctionLikeType } from "../react.type.js";

/** `use` followed by a capital letter or a digit, as React's rules of hooks name a hook. */
const HOOK_NAME = /^use[A-Z0-9]/u;

/** A name that starts with a capital letter, as JSX requires of a component. */
const COMPONENT_NAME = /^[A-Z]/u;

/**
 * The React kind of a named function: `hook` for a function named `use`
 * plus a capital letter, in any file, and `react-component` for a
 * PascalCase function in a `.tsx` or `.jsx` file that returns JSX.
 * Anything else has none, so a lower-case function that returns JSX, or a
 * PascalCase function in a `.ts` file, stays a `function`.
 *
 * @param options - The declared name, the function, and whether the file can hold JSX.
 * @returns The React kind, or `undefined`.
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
                containsJsx(node),
        );
}

function containsJsx(node: Node): boolean {
    return (
        isJsx(node) ||
        node.getFirstDescendant((descendant) => isJsx(descendant)) !== undefined
    );
}

function isJsx(node: Node): boolean {
    return (
        Node.isJsxElement(node) ||
        Node.isJsxSelfClosingElement(node) ||
        Node.isJsxFragment(node)
    );
}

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
