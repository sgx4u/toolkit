import { Node } from "ts-morph";
import type { SourceFile } from "ts-morph";

/**
 * The `"use client"` and `"use server"` directives a file begins with.
 * Only the directive prologue counts: string statements before any other
 * statement. A directive inside a function is not read.
 *
 * @param sourceFile - Any source file.
 * @returns `client` and `server`, each present only when its directive is.
 */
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
