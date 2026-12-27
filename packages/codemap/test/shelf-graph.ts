import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig } from "../src/config/load-config/load-config.js";
import { extractProjectFacts } from "../src/extract/extract-project-facts/extract-project-facts.js";
import { buildGraph } from "../src/graph/build-graph/build-graph.js";
import { layoutGraph } from "../src/graph/layout-graph/layout-graph.js";
import type { PositionedGraphType } from "../src/graph/layout-graph/layout-graph.type.js";
import { readNotes } from "../src/notes/read-notes-directory/read-notes-directory.js";

const fixtures = fileURLToPath(new URL("fixtures/", import.meta.url));

/**
 * Builds the whole map of the Shelf fixture with its notes, as
 * `codemap build` does.
 *
 * @returns The map with positions.
 */
export async function buildShelfGraph(): Promise<PositionedGraphType> {
    const config = await loadConfig({
        configPath: path.join(fixtures, "shelf/docs/graph/codemap.config.json"),
    });
    const notesDirectory = path.join(fixtures, "shelf-notes");
    return layoutGraph(
        buildGraph({
            config,
            facts: extractProjectFacts(config),
            notes: await readNotes(notesDirectory),
        }),
    );
}
