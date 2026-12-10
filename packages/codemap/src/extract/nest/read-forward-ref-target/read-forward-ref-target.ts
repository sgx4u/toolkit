import { Node } from "ts-morph";
import { readNestImportName } from "../read-nest-decorator/read-nest-decorator.js";
import { resolveClassId } from "../resolve-class-id/resolve-class-id.js";

/**
 * The id of the class a Nest `forwardRef(() => SomeClass)` names, when
 * that class is on the map.
 *
 * Only a call to `forwardRef` imported from `@nestjs/common` counts, with
 * one argument: an arrow function whose body is the class name alone
 * (parentheses allowed). An arrow function with a body block, or a
 * `forwardRef` from anywhere else, gives `undefined`.
 *
 * @param options - The absolute root, any expression, and optionally every listed source path.
 * @returns The class's node id, or `undefined`.
 */
export function readForwardRefTarget(options: {
    root: string;
    expression: Node | undefined;
    sourcePaths?: ReadonlySet<string> | undefined;
}): string | undefined {
    const { root, expression, sourcePaths } = options;
    if (
        !Node.isCallExpression(expression) ||
        readNestImportName(expression.getExpression()) !== "forwardRef"
    ) {
        return undefined;
    }
    const [callback, ...rest] = expression.getArguments();
    if (!Node.isArrowFunction(callback) || rest.length > 0) {
        return undefined;
    }
    let body: Node = callback.getBody();
    while (Node.isParenthesizedExpression(body)) {
        body = body.getExpression();
    }
    return Node.isIdentifier(body)
        ? resolveClassId({ root, symbol: body.getSymbol(), sourcePaths })
        : undefined;
}
