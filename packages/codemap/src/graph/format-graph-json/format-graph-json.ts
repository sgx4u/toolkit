import { FACTS_GENERATED_BY } from "../../constants/facts.constants.js";
import { GRAPH_SCHEMA_VERSION } from "../../constants/graph.constants.js";
import { toStableJson } from "../../utils/stable-json.util.js";
import type { GraphType } from "../build-graph/build-graph.type.js";
import type { PositionedGraphType } from "../layout-graph/layout-graph.type.js";

/**
 * The exact text of `graph.json`: `schema`, `inputsHash`, `generatedBy`, the
 * project and every layer, with keys sorted at every depth, tab indented,
 * ending in one newline.
 */
export function formatGraphJson(options: {
    graph: GraphType | PositionedGraphType;
    inputsHash: string;
}): string {
    const { graph, inputsHash } = options;
    const content = {
        schema: GRAPH_SCHEMA_VERSION,
        inputsHash,
        generatedBy: FACTS_GENERATED_BY,
        project: graph.project,
        layers: graph.layers,
    };

    return `${toStableJson(content, "\t")}\n`;
}
