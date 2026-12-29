import { GRAPH_JSON_FILE } from "../../constants/graph.constants.js";
import { readViewFile } from "../../graph/write-view-file/write-view-file.js";

/**
 * Says why the committed `graph.json` no longer shows the code and the notes:
 * the file is missing, is not JSON, or stores another inputs hash.
 */
export async function findViewDrift(options: {
    viewDirectory: string;
    inputsHash: string;
    configOption?: string | undefined;
}): Promise<string | undefined> {
    const { viewDirectory, inputsHash, configOption = "" } = options;
    const text = await readViewFile({ viewDirectory, name: GRAPH_JSON_FILE });
    if (text === undefined) {
        return `not built, run codemap build${configOption}`;
    }

    return readInputsHash(text) === inputsHash
        ? undefined
        : `out of date, run codemap build${configOption}`;
}

/**
 * The `inputsHash` of a `graph.json`, or `undefined` when it is not readable.
 */
function readInputsHash(text: string): unknown {
    try {
        const content: unknown = JSON.parse(text);
        return typeof content === "object" && content !== null
            ? (content as { inputsHash?: unknown }).inputsHash
            : undefined;
    } catch {
        return undefined;
    }
}
