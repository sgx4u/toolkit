import { ts } from "ts-morph";
import type { Node, Type, TypeNode } from "ts-morph";
import { formatTypeText } from "../format-type-text/format-type-text.js";
import { widenLiteralTypes } from "../widen-literal-types/widen-literal-types.js";
import { readSourceText } from "../read-source-text/read-source-text.js";
import { orderTypeText } from "../order-type-text/order-type-text.js";

const TYPE_FORMAT_FLAGS =
    ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope |
    ts.TypeFormatFlags.NoTruncation |
    ts.TypeFormatFlags.WriteArrowStyleSignature;

/**
 * Reads the type of a parameter, return value or constant as readable text, and
 * says whether it is an unresolved `any`. The members of unions, intersections
 * and object types are put in a fixed order, so the same code gives the same
 * text whatever else is in the project.
 */
export function readTypeText(options: {
    type: Type;
    enclosingNode: Node;
    typeNode: TypeNode | undefined;
    widenLiterals?: boolean;
}): { text: string; unresolved: boolean } {
    const { type, enclosingNode, typeNode, widenLiterals = false } = options;
    if (type.isAny()) {
        const written =
            typeNode === undefined ? undefined : readSourceText(typeNode);
        if (written === "any") {
            return { text: "any", unresolved: false };
        }

        return {
            text: written === undefined ? "any" : formatTypeText(written),
            unresolved: true,
        };
    }

    const text = type.getText(enclosingNode, TYPE_FORMAT_FLAGS);

    return {
        text: formatTypeText(
            orderTypeText(widenLiterals ? widenLiteralTypes(text) : text),
        ),
        unresolved: false,
    };
}
