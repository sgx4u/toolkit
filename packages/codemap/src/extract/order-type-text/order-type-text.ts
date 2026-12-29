import { ts } from "ts-morph";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";

/** What the type text is parsed after, so it reads as a type. */
const PREFIX = "type _ = ";

/** The union members that are written after every other one. */
const LAST_MEMBERS = ["null", "undefined"];

/** The `import("…").` the type checker puts before a name it cannot see. */
const IMPORT_QUALIFIER = /import\((["'])[^"']*\1\)\./g;

/**
 * Puts the members of every union, intersection and object type in type text in
 * a fixed order. The type checker writes some of them in the order it first met
 * them, anywhere in the project, so an unrelated file could change the text.
 * Union and intersection members are sorted by their text, with `null` and
 * `undefined` last, and a member written twice is kept once. Object members are
 * sorted by name; those with one name, and unnamed ones, keep their order.
 */
export function orderTypeText(text: string): string {
    const sourceFile = ts.createSourceFile(
        "type.ts",
        PREFIX + text,
        ts.ScriptTarget.Latest,
    );
    const source = sourceFile.text;

    /** A stretch of the source, with each of its nodes rendered in turn. */
    const splice = (node: ts.Node, start: number, end: number): string => {
        let result = "";
        let copiedUpTo = start;
        ts.forEachChild(node, (child) => {
            const childStart = child.getStart(sourceFile);
            result += source.slice(copiedUpTo, childStart) + render(child);
            copiedUpTo = child.getEnd();
        });

        return result + source.slice(copiedUpTo, end);
    };

    const render = (node: ts.Node): string => {
        if (ts.isUnionTypeNode(node)) {
            return orderMembers(node.types.map(render)).join(" | ");
        }
        if (ts.isIntersectionTypeNode(node)) {
            return orderMembers(node.types.map(render)).join(" & ");
        }
        // `(string | string)[]` is left with one member, which needs no brackets.
        if (
            ts.isParenthesizedTypeNode(node) &&
            ts.isUnionTypeNode(node.type) &&
            orderMembers(node.type.types.map(render)).length === 1
        ) {
            return render(node.type);
        }
        if (ts.isTypeLiteralNode(node) && node.members.length > 1) {
            const members = node.members
                .map((member) => ({
                    name: member.name?.getText(sourceFile) ?? "",
                    text: render(member),
                }))
                .sort((left, right) => compareCodeUnits(left.name, right.name));
            const first = node.members[0] as ts.TypeElement;
            const last = node.members.at(-1) as ts.TypeElement;
            return [
                source.slice(
                    node.getStart(sourceFile),
                    first.getStart(sourceFile),
                ),
                members.map((member) => member.text).join(" "),
                source.slice(last.getEnd(), node.getEnd()),
            ].join("");
        }

        return splice(node, node.getStart(sourceFile), node.getEnd());
    };

    const [alias] = sourceFile.statements;

    return render((alias as ts.TypeAliasDeclaration).type);
}

/** Members without repeats, sorted by what a reader sees of them. */
function orderMembers(members: readonly string[]): string[] {
    const readKey = (member: string): string =>
        `${LAST_MEMBERS.indexOf(member) + 1}${member.replace(IMPORT_QUALIFIER, "")}`;

    return [...new Set(members)].sort(
        (left, right) =>
            compareCodeUnits(readKey(left), readKey(right)) ||
            compareCodeUnits(left, right),
    );
}
