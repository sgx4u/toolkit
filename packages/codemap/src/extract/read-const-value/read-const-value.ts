import { Node } from "ts-morph";
import type { Expression } from "ts-morph";

/** The value of the `const` a name stands for, or the expression itself. */
export function readConstValue(expression: Expression): Expression {
    if (
        Node.isAsExpression(expression) ||
        Node.isSatisfiesExpression(expression) ||
        Node.isParenthesizedExpression(expression)
    ) {
        return readConstValue(expression.getExpression());
    }
    if (!Node.isIdentifier(expression)) {
        return expression;
    }

    const parent = expression.getParent();
    const symbol = Node.isShorthandPropertyAssignment(parent)
        ? parent.getValueSymbol()
        : expression.getSymbol();
    const declaration = (
        symbol?.getAliasedSymbol() ?? symbol
    )?.getValueDeclaration();
    const value =
        Node.isVariableDeclaration(declaration) &&
        declaration.getVariableStatement()?.getDeclarationKind() === "const"
            ? declaration.getInitializer()
            : undefined;

    return value === undefined || Node.isIdentifier(value)
        ? expression
        : readConstValue(value);
}
