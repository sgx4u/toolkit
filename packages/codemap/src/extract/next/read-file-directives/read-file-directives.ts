import { Node } from "ts-morph";
import type { SourceFile } from "ts-morph";

/** The `"use client"` and `"use server"` directives a file begins with. */
export function readFileDirectives(sourceFile: SourceFile): {
    client?: true;
    server?: true;
} {
    const directives: { client?: true; server?: true } = {};
    for (const statement of sourceFile.getStatements()) {
        const expression = Node.isExpressionStatement(statement)
            ? statement.getExpression()
            : undefined;
        if (!Node.isStringLiteral(expression)) {
            break;
        }

        const value = expression.getLiteralValue();
        if (value === "use client") {
            directives.client = true;
        } else if (value === "use server") {
            directives.server = true;
        }
    }

    return directives;
}
