import type { GraphNodeKindType } from "../../graph/build-graph/build-graph.type.js";

/** One node a search found. */
export type SearchResultType = {
    id: string;
    kind: GraphNodeKindType;
    label: string;
};

/** Finds nodes by the words of a query, best match first. */
export type SearchType = (query: string) => SearchResultType[];
