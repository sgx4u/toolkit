import { ts } from "ts-morph";

/** What the type text is parsed after, so it reads as a type. */
const PREFIX = "type _ = ";

/**
 * Replaces every literal type in type text with its base type: a string becomes
 * `string`, a number `number` (a leading minus goes too), a bigint `bigint` and
 * `true` or `false` `boolean`.
 */
export function widenLiteralTypes(text: string): string {
    const sourceFile = ts.createSourceFile(
        "type.ts",
        PREFIX + text,
        ts.ScriptTarget.Latest,
    );
    const replacements: { start: number; end: number; text: string }[] = [];

    const visit = (node: ts.Node): void => {
        if (ts.isImportTypeNode(node)) {
            node.typeArguments?.forEach(visit);
            return;
        }
        if (ts.isLiteralTypeNode(node)) {
            const base = readBaseType(node.literal);
            if (base !== undefined) {
                replacements.push({
                    start: node.getStart(sourceFile) - PREFIX.length,
                    end: node.getEnd() - PREFIX.length,
                    text: base,
                });
            }

            return;
        }

        ts.forEachChild(node, visit);
    };
    ts.forEachChild(sourceFile, visit);

    let result = "";
    let copiedUpTo = 0;
    for (const replacement of replacements) {
        result += text.slice(copiedUpTo, replacement.start) + replacement.text;
        copiedUpTo = replacement.end;
    }

    return result + text.slice(copiedUpTo);
}

/** The base type of a literal type's literal, or `undefined` for `null`. */
function readBaseType(literal: ts.Node): string | undefined {
    switch (literal.kind) {
        case ts.SyntaxKind.StringLiteral:
        case ts.SyntaxKind.NoSubstitutionTemplateLiteral:
            return "string";
        case ts.SyntaxKind.NumericLiteral:
            return "number";
        case ts.SyntaxKind.BigIntLiteral:
            return "bigint";
        case ts.SyntaxKind.TrueKeyword:
        case ts.SyntaxKind.FalseKeyword:
            return "boolean";
        default:
            return ts.isPrefixUnaryExpression(literal)
                ? readBaseType(literal.operand)
                : undefined;
    }
}
