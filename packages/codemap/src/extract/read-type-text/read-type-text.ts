import { ts } from "ts-morph";
import type { Node, Type, TypeNode } from "ts-morph";
import { formatTypeText } from "../format-type-text/format-type-text.js";

const TYPE_FORMAT_FLAGS =
    ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope |
    ts.TypeFormatFlags.NoTruncation |
    ts.TypeFormatFlags.WriteArrowStyleSignature;

/**
 * Reads the type of a parameter, return value or constant as readable text, and says whether it is an unresolved `any`.
 *
 * The text comes from the type checker, written as seen from
 * `enclosingNode`, then passed through `formatTypeText`. A type that
 * resolved to `any` without being written as `any` (a type from a package
 * that is not installed, or an untyped parameter) is `unresolved`; when an
 * annotation exists, its text is kept instead of `any`.
 *
 * @param options - The type, the node it is seen from, and its annotation when there is one.
 * @returns The type text and whether it is unresolved.
 */
export function readTypeText(options: {
    type: Type;
    enclosingNode: Node;
    typeNode: TypeNode | undefined;
}): { text: string; unresolved: boolean } {
    const { type, enclosingNode, typeNode } = options;
    if (type.isAny()) {
        const written = typeNode?.getText();
        if (written === "any") {
            return { text: "any", unresolved: false };
        }
        return {
            text: written === undefined ? "any" : formatTypeText(written),
            unresolved: true,
        };
    }
    return {
        text: formatTypeText(type.getText(enclosingNode, TYPE_FORMAT_FLAGS)),
        unresolved: false,
    };
}
