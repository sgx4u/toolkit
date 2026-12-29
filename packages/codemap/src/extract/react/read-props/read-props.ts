import { Node } from "ts-morph";
import type { Symbol as MorphSymbol, Type } from "ts-morph";
import type { PropFactType } from "../../extract-file-facts/extract-file-facts.type.js";
import { formatTypeText } from "../../format-type-text/format-type-text.js";
import { readSourceText } from "../../read-source-text/read-source-text.js";
import { readTypeText } from "../../read-type-text/read-type-text.js";
import { compareCodeUnits } from "../../../utils/compare-code-units.util.js";
import type { FunctionLikeType } from "../react.type.js";

/** Splits type text into the identifiers it names. */
const NOT_IDENTIFIER = /[^\w$]+/u;

/**
 * The props of a React component: one fact per property of its first
 * parameter's type that the repository itself declares, those of the
 * component's own file first, each file's in the order they are declared, with
 * the type text as seen from the component and `optional` when the property is.
 * For a union of types, a property only some of them have is listed too, as
 * optional.
 */
export function readProps(fn: FunctionLikeType): PropFactType[] | undefined {
    const [parameter] = fn.getParameters();
    if (parameter === undefined) {
        return undefined;
    }

    const constraints = fn.getTypeParameters().flatMap((typeParameter) => {
        const constraint = typeParameter.getConstraint();

        return constraint === undefined
            ? []
            : [
                  {
                      name: typeParameter.getName(),
                      text: formatTypeText(readSourceText(constraint)),
                  },
              ];
    });

    const compare = compareProps(fn.getSourceFile().getFilePath());

    // `props?: Props` and `Props | null` have no properties of their own.
    return listProps(parameter.getType().getNonNullableType(), compare).map(
        ({ symbols, isPartial }) => {
            const [first] = symbols as [MorphSymbol];
            const read = symbols.map((symbol) => {
                const [declaration] = listOwnDeclarations(symbol);

                return readTypeText({
                    type: symbol.getTypeAtLocation(parameter),
                    enclosingNode: fn,
                    typeNode:
                        Node.isPropertySignature(declaration) ||
                        Node.isPropertyDeclaration(declaration)
                            ? declaration.getTypeNode()
                            : undefined,
                });
            });
            const text = joinTypes(read.map((type) => type.text));

            const prop: PropFactType = { name: first.getName(), type: text };
            if (isPartial || first.isOptional()) {
                prop.optional = true;
            }

            const names = new Set(text.split(NOT_IDENTIFIER));
            const constraint = constraints.find((candidate) =>
                names.has(candidate.name),
            );
            if (constraint !== undefined) {
                prop.constraint = constraint.text;
            }
            if (read.some((type) => type.unresolved)) {
                prop.unresolved = true;
            }

            return prop;
        },
    );
}

/**
 * Orders props by where the repository declares each, those of the component's
 * own file first, then by name. The type checker lists the props of a union or
 * mapped type, such as `Omit<…>`, in an order that an unrelated file can change.
 */
function compareProps(
    componentFile: string,
): (left: MorphSymbol, right: MorphSymbol) => number {
    // 0 for the component's file, 1 for another, 2 for a prop declared nowhere.
    const rank = (declaration: Node | undefined): number =>
        declaration === undefined
            ? 2
            : Number(
                  declaration.getSourceFile().getFilePath() !== componentFile,
              );

    return (left, right) => {
        const [first] = listOwnDeclarations(left);
        const [second] = listOwnDeclarations(right);
        const byPlace =
            rank(first) - rank(second) ||
            (first === undefined || second === undefined
                ? 0
                : comparePlaces(first, second));

        return byPlace || compareCodeUnits(left.getName(), right.getName());
    };
}

/**
 * The repository's own properties of a type, in `compare` order. A union's
 * shared properties have one symbol each; a property only some of its types
 * have is partial, with the symbol of each that has it.
 */
function listProps(
    type: Type,
    compare: (left: MorphSymbol, right: MorphSymbol) => number,
): { symbols: MorphSymbol[]; isPartial: boolean }[] {
    const shared = type.getProperties();
    const sharedNames = new Set(shared.map((symbol) => symbol.getName()));
    const partial = new Map<string, MorphSymbol[]>();
    for (const member of type.isUnion() ? type.getUnionTypes() : []) {
        for (const symbol of member.getProperties()) {
            const name = symbol.getName();
            if (!sharedNames.has(name)) {
                partial.set(name, [...(partial.get(name) ?? []), symbol]);
            }
        }
    }

    return [
        ...shared.map((symbol) => ({ symbols: [symbol], isPartial: false })),
        ...[...partial.values()].map((symbols) => ({
            symbols,
            isPartial: true,
        })),
    ]
        .map(({ symbols, isPartial }) => ({
            symbols: symbols
                .filter((symbol) => isOwnProp(symbol))
                .sort(compare),
            isPartial,
        }))
        .filter(({ symbols }) => symbols.length > 0)
        .sort((left, right) => compare(left.symbols[0]!, right.symbols[0]!));
}

/** The repository's own declarations of a property, in the order of their places. */
function listOwnDeclarations(symbol: MorphSymbol): Node[] {
    return symbol
        .getDeclarations()
        .filter((declaration) => {
            const sourceFile = declaration.getSourceFile();

            return !(
                sourceFile.isInNodeModules() ||
                sourceFile.isFromExternalLibrary() ||
                declaration
                    .getProject()
                    .getProgram()
                    .compilerObject.isSourceFileDefaultLibrary(
                        sourceFile.compilerNode,
                    )
            );
        })
        .sort(comparePlaces);
}

/** One type text for a property that several types of a union declare. */
function joinTypes(texts: readonly string[]): string {
    const [first, ...others] = [...new Set(texts)].sort(compareCodeUnits) as [
        string,
        ...string[],
    ];

    return others.length === 0
        ? first
        : [first, ...others]
              // A function type swallows the `|` after it unless wrapped.
              .map((text) => (text.includes("=>") ? `(${text})` : text))
              .join(" | ");
}

/** Orders two nodes by file path, then by position. */
function comparePlaces(left: Node, right: Node): number {
    return (
        compareCodeUnits(
            left.getSourceFile().getFilePath(),
            right.getSourceFile().getFilePath(),
        ) || left.getStart() - right.getStart()
    );
}

/**
 * Whether the property is declared outside `node_modules` and TypeScript's
 * lib, or has no declaration (a synthesized property).
 */
function isOwnProp(symbol: MorphSymbol): boolean {
    return (
        symbol.getDeclarations().length === 0 ||
        listOwnDeclarations(symbol).length > 0
    );
}
