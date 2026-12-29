import { Node } from "ts-morph";
import type { Identifier } from "ts-morph";
import type { FunctionLikeType } from "../react.type.js";

/** The React wrappers whose first argument is the component itself. */
const COMPONENT_WRAPPERS = new Set(["memo", "forwardRef"]);

/**
 * The function inside a constant's initializer: the initializer itself when it
 * is an arrow function or function expression, or the function passed to
 * `memo()` or `forwardRef()` (also as `React.memo()`, and nested as
 * `memo(forwardRef(…))`), written there or named, as in `memo(CardImpl)`.
 */
export function unwrapComponent(
    initializer: Node | undefined,
    seen: Set<Node> = new Set(),
): FunctionLikeType | undefined {
    if (
        Node.isArrowFunction(initializer) ||
        Node.isFunctionExpression(initializer)
    ) {
        return initializer;
    }

    const wrapped = readWrappedArgument(initializer);

    return Node.isIdentifier(wrapped)
        ? findNamedFunction(wrapped, seen)
        : wrapped === undefined
          ? undefined
          : unwrapComponent(wrapped, seen);
}

/** What `memo(…)` or `forwardRef(…)` is given; `undefined` for anything else. */
export function readWrappedArgument(node: Node | undefined): Node | undefined {
    if (!Node.isCallExpression(node)) {
        return undefined;
    }

    const callee = node.getExpression();
    const name = Node.isIdentifier(callee)
        ? callee.getText()
        : Node.isPropertyAccessExpression(callee)
          ? callee.getName()
          : undefined;

    return name !== undefined && COMPONENT_WRAPPERS.has(name)
        ? node.getArguments()[0]
        : undefined;
}

/** The function a name stands for, followed through imports. */
function findNamedFunction(
    name: Identifier,
    seen: Set<Node>,
): FunctionLikeType | undefined {
    const symbol = name.getSymbol();
    for (const declaration of (
        symbol?.getAliasedSymbol() ?? symbol
    )?.getDeclarations() ?? []) {
        if (seen.has(declaration)) {
            continue;
        }

        seen.add(declaration);
        if (Node.isFunctionDeclaration(declaration)) {
            return declaration;
        }
        if (Node.isVariableDeclaration(declaration)) {
            return unwrapComponent(declaration.getInitializer(), seen);
        }
    }

    return undefined;
}
