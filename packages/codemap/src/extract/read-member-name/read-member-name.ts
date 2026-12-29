import { Node, ts } from "ts-morph";
import type {
    GetAccessorDeclaration,
    MethodDeclaration,
    SetAccessorDeclaration,
} from "ts-morph";

/** A character that joins a word, so two such tokens need a space between them. */
const WORD_CHARACTER = /[\w$]/u;

/** The name of a method or accessor as its node id writes it. */
export function readMemberName(
    member: MethodDeclaration | GetAccessorDeclaration | SetAccessorDeclaration,
): string {
    const nameNode = member.getNameNode();
    if (!Node.isComputedPropertyName(nameNode)) {
        return member.getName();
    }

    const sourceFile = nameNode.getSourceFile().compilerNode;
    let name = "";
    const visit = (current: ts.Node): void => {
        const children = current.getChildren(sourceFile);
        if (children.length > 0) {
            children.forEach(visit);
            return;
        }

        const text = current.getText(sourceFile);
        if (
            WORD_CHARACTER.test(name.at(-1) ?? "") &&
            WORD_CHARACTER.test(text.at(0) ?? "")
        ) {
            name += " ";
        }

        name += text;
    };
    visit(nameNode.compilerNode);

    return name;
}
