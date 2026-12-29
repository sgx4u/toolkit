import { ts } from "ts-morph";
import type { Node } from "ts-morph";

/** A node's text without comments or JSDoc, as the tokens in source order. */
export function readSourceText(
    node: Node,
    replace?: (descendant: ts.Node) => string | undefined,
): string {
    const sourceFile = node.getSourceFile().compilerNode;
    const parts: string[] = [];
    let previousEnd = -1;

    const visit = (current: ts.Node): void => {
        if (
            current.kind >= ts.SyntaxKind.FirstJSDocNode &&
            current.kind <= ts.SyntaxKind.LastJSDocNode
        ) {
            return;
        }

        const placeholder =
            current === node.compilerNode ? undefined : replace?.(current);
        const children =
            placeholder === undefined ? current.getChildren(sourceFile) : [];
        if (placeholder === undefined && children.length > 0) {
            children.forEach(visit);
            return;
        }

        const text =
            placeholder ?? current.getText(sourceFile).replace(/\r\n?/g, "\n");
        if (text === "") {
            return;
        }
        if (previousEnd >= 0 && current.getStart(sourceFile) > previousEnd) {
            parts.push(" ");
        }

        parts.push(text);
        previousEnd = current.getEnd();
    };

    visit(node.compilerNode);

    return parts.join("");
}
