import { Node } from "ts-morph";
import type { FunctionLikeType } from "../react.type.js";

/** The React wrappers whose first argument is the component itself. */
const COMPONENT_WRAPPERS = new Set(["memo", "forwardRef"]);

/**
 * The function inside a constant's initializer: the initializer itself
 * when it is an arrow function or function expression, or the function
 * passed to `memo()` or `forwardRef()` (also as `React.memo()`, and nested
 * as `memo(forwardRef(…))`). Any other initializer has none.
 *
 * @param initializer - A constant's initializer, if any.
 * @returns The function, or `undefined`.
 */
export function unwrapComponent(
    initializer: Node | undefined,
): FunctionLikeType | undefined {
    if (
        Node.isArrowFunction(initializer) ||
        Node.isFunctionExpression(initializer)
    ) {
        return initializer;
    }
    if (!Node.isCallExpression(initializer)) {
        return undefined;
    }
    const callee = initializer.getExpression();
    const name = Node.isIdentifier(callee)
        ? callee.getText()
        : Node.isPropertyAccessExpression(callee)
          ? callee.getName()
          : undefined;
    if (name === undefined || !COMPONENT_WRAPPERS.has(name)) {
        return undefined;
    }
    return unwrapComponent(initializer.getArguments()[0]);
}
