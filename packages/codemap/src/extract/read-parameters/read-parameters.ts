import { Node } from "ts-morph";
import type { ParameterDeclaration } from "ts-morph";
import type { ParameterFactType } from "../extract-file-facts/extract-file-facts.type.js";
import { readTypeText } from "../read-type-text/read-type-text.js";

/**
 * Reads the parameters of a function, method, constructor or setter as facts.
 *
 * Each fact has the name, the readable type text, and flags for optional,
 * rest and unresolved parameters. A destructured parameter is named by its
 * element names only, such as `{ items }`; default values are never read.
 *
 * @param parameters - The parameter declarations, in order.
 * @returns One fact per parameter, in order.
 */
export function readParameters(
    parameters: readonly ParameterDeclaration[],
): ParameterFactType[] {
    return parameters.map((parameter) => {
        const { text, unresolved } = readTypeText({
            type: parameter.getType(),
            enclosingNode: parameter,
            typeNode: parameter.getTypeNode(),
        });
        const fact: ParameterFactType = {
            name: readParameterName(parameter),
            type: text,
        };
        if (parameter.isRestParameter()) {
            fact.rest = true;
        } else if (parameter.isOptional()) {
            fact.optional = true;
        }
        if (unresolved) {
            fact.unresolved = true;
        }
        return fact;
    });
}

function readParameterName(parameter: ParameterDeclaration): string {
    const nameNode = parameter.getNameNode();
    if (Node.isObjectBindingPattern(nameNode)) {
        const names = nameNode
            .getElements()
            .map((element) => element.getName());
        return `{ ${names.join(", ")} }`;
    }
    if (Node.isArrayBindingPattern(nameNode)) {
        const names = nameNode
            .getElements()
            .map((element) =>
                Node.isBindingElement(element) ? element.getName() : "",
            );
        return `[${names.join(", ")}]`;
    }
    return nameNode.getText();
}
