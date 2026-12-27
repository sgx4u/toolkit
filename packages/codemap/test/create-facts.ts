import type {
    DeclarationNodeFactType,
    EdgeRelationType,
    FileFactsType,
} from "../src/extract/extract-file-facts/extract-file-facts.type.js";

/**
 * Builds the facts of one file for a test.
 *
 * @param file - The repository path.
 * @param declarations - The declarations by the part of their id after `#`: the fields that differ from an exported function.
 * @param edges - The edges that start in the file, as `[from, relation, to]`.
 * @returns The facts, as the extractor gives them.
 */
export function createFacts(
    file: string,
    declarations: Readonly<
        Record<string, Partial<DeclarationNodeFactType>>
    > = {},
    edges: ReadonlyArray<readonly [string, EdgeRelationType, string]> = [],
): FileFactsType {
    return {
        file,
        fileHash: "f00000000000",
        edges: edges.map(([from, rel, to]) => ({ from, to, rel })),
        nodes: [
            { id: file, kind: "file", line: 1 },
            ...Object.entries(declarations).map(
                ([name, fields], index): DeclarationNodeFactType => ({
                    id: `${file}#${name}`,
                    kind: "function",
                    line: index + 1,
                    exported: true,
                    factsHash: "a00000000000",
                    bodyHash: "b00000000000",
                    ...fields,
                }),
            ),
        ],
    };
}
