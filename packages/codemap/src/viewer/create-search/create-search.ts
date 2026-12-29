import type { GraphNodeType } from "../../graph/build-graph/build-graph.type.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import type { SearchResultType, SearchType } from "./create-search.type.js";

type EntryType = {
    result: SearchResultType;

    /** The lowercase texts to look in, the most telling one first. */
    texts: readonly [label: string, id: string, summary: string, rules: string];
};

/** What a word costs by the text it is found in: a match in a name beats one in a rule. */
const TEXT_COSTS = [2, 4, 5, 6] as const;

/** Prepares a search over every node's name, id, summary and rules. */
export function createSearch(nodes: Iterable<GraphNodeType>): SearchType {
    const entries = [...nodes]
        .filter((node) => node.kind !== "more")
        .map(createEntry);

    return (query) => {
        const words = query.toLowerCase().split(/\s+/u).filter(Boolean);
        if (words.length === 0) {
            return [];
        }

        return entries
            .flatMap(({ result, texts }) => {
                const cost = measureCost(texts, words);

                return cost === undefined ? [] : [{ result, cost }];
            })
            .sort(
                (left, right) =>
                    left.cost - right.cost ||
                    left.result.label.length - right.result.label.length ||
                    compareCodeUnits(left.result.id, right.result.id),
            )
            .map(({ result }) => result);
    };
}

/** Prepares one node for the search. */
function createEntry(node: GraphNodeType): EntryType {
    const { id, kind, label, summary = "", rules = [] } = node;

    return {
        result: { id, kind, label },
        texts: [
            label.toLowerCase(),
            id.toLowerCase(),
            summary.toLowerCase(),
            rules.join("\n").toLowerCase(),
        ],
    };
}

/** The sum over all words, or `undefined` when a word is nowhere in the node. */
function measureCost(
    texts: EntryType["texts"],
    words: readonly string[],
): number | undefined {
    let total = 0;
    for (const word of words) {
        const index = texts.findIndex((text) => text.includes(word));
        const cost = TEXT_COSTS[index];
        if (cost === undefined) {
            return undefined;
        }

        const label = texts[0];
        total += label === word ? 0 : label.startsWith(word) ? 1 : cost;
    }

    return total;
}
