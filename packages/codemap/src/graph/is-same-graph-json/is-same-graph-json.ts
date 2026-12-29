import type { GraphType } from "../build-graph/build-graph.type.js";
import { formatGraphJson } from "../format-graph-json/format-graph-json.js";

/** Whether a committed `graph.json` holds exactly this graph, whatever its positions are. */
export function isSameGraphJson(options: {
    committed: string;
    graph: GraphType;
    inputsHash: string;
}): boolean {
    const { committed, graph, inputsHash } = options;
    const content = parseJson(committed);
    // Only the exact bytes `build` writes count, whatever the values are.
    if (toText(content) !== committed) {
        return false;
    }

    let positionCount = 0;
    const withoutPositions = toText(content, (key, value) => {
        if ((key === "x" || key === "y") && Number.isInteger(value)) {
            positionCount += 1;
            return undefined;
        }

        return value;
    });

    const nodeCount = Object.values(graph.layers).reduce(
        (count, layer) => count + layer.nodes.length,
        0,
    );

    return (
        positionCount === nodeCount * 2 &&
        withoutPositions === formatGraphJson({ graph, inputsHash })
    );
}

/** Parses JSON; `undefined` when it is not valid. */
function parseJson(text: string): unknown {
    try {
        return JSON.parse(text);
    } catch {
        return undefined;
    }
}

/** Writes a value in the format of `graph.json`. */
function toText(
    content: unknown,
    replacer?: (key: string, value: unknown) => unknown,
): string {
    return `${JSON.stringify(content, replacer, "\t")}\n`;
}
