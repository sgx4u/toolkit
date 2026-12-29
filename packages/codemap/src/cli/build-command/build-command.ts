import { readFile } from "node:fs/promises";
import { loadConfig } from "../../config/load-config/load-config.js";
import {
    GRAPH_JSON_FILE,
    VIEW_HTML_FILE,
} from "../../constants/graph.constants.js";
import { extractProjectFacts } from "../../extract/extract-project-facts/extract-project-facts.js";
import { buildGraph } from "../../graph/build-graph/build-graph.js";
import type { GraphType } from "../../graph/build-graph/build-graph.type.js";
import { computeInputsHash } from "../../graph/compute-inputs-hash/compute-inputs-hash.js";
import { formatGraphJson } from "../../graph/format-graph-json/format-graph-json.js";
import { isSameGraphJson } from "../../graph/is-same-graph-json/is-same-graph-json.js";
import {
    readViewFile,
    writeViewFile,
} from "../../graph/write-view-file/write-view-file.js";
import {
    parseNotesTexts,
    readNotesTexts,
} from "../../notes/read-notes-directory/read-notes-directory.js";
import type { PositionedGraphType } from "../../graph/layout-graph/layout-graph.type.js";
import { readViewerScript } from "../../viewer-html/read-viewer-script/read-viewer-script.js";
import { renderViewerHtml } from "../../viewer-html/render-viewer-html/render-viewer-html.js";
import type { CliCommandContextType } from "../command-registry/command-registry.type.js";
import type { ExitCodeType } from "../run-cli/run-cli.type.js";
import {
    formatOption,
    toRelativePath,
} from "../../utils/format-option.util.js";

/**
 * Runs `codemap build [--check]`: extracts the facts in memory, joins them with
 * the notes, and writes the map to `graph.json` and to the page `index.html` in
 * `out.view`.
 */
export async function runBuildCommand(
    context: CliCommandContextType,
): Promise<ExitCodeType> {
    const { argv, stdout, stderr, configPath } = context;
    const unexpected = argv.find((argument) => argument !== "--check");
    if (unexpected !== undefined) {
        stderr.write(
            `codemap build: unexpected argument "${unexpected}". It takes --check.\n`,
        );
        return 2;
    }

    const config = await loadConfig({ configPath });
    const facts = extractProjectFacts(config, (message) => {
        stderr.write(`codemap build: warning: ${message}\n`);
    });
    const notesTexts = await readNotesTexts(config.out.notes);
    const inputsHash = computeInputsHash({
        configText: await readFile(config.configPath, "utf8"),
        facts,
        notesTexts,
    });

    const graph = buildGraph({
        config,
        facts,
        notes: parseNotesTexts({
            notesDirectory: config.out.notes,
            texts: notesTexts,
        }),
    });

    const viewDirectory = config.out.view;
    const script = await readViewerScript();

    if (argv.includes("--check")) {
        const outdated = await findOutdatedFile({
            viewDirectory,
            graph,
            inputsHash,
            script,
        });
        stdout.write(
            outdated === undefined
                ? "codemap build --check: the view is up to date.\n"
                : `codemap build --check: ${outdated} is missing or out of date. Run codemap build${formatOption("--config", context.isConfigPathGiven ? toRelativePath(context.cwd, configPath) : undefined)}.\n`,
        );
        return outdated === undefined ? 0 : 1;
    }

    const graphText = await readGraphText({ viewDirectory, graph, inputsHash });

    const results: string[] = [];
    for (const [name, text] of [
        [GRAPH_JSON_FILE, graphText],
        [VIEW_HTML_FILE, renderPage(graphText, script)],
    ] as const) {
        const result = await writeViewFile({ viewDirectory, name, text });
        results.push(`${name} ${result}`);
    }

    const layerCount = Object.keys(graph.layers).length;
    const isCurrent = results.every((result) => result.endsWith(" kept"));
    stdout.write(
        `codemap build: ${isCurrent ? "the view is up to date, " : ""}${results.join(", ")}, ${layerCount} layers.\n`,
    );

    return 0;
}

/** The first view file that is not the one `build` would write. */
async function findOutdatedFile(options: {
    viewDirectory: string;
    graph: GraphType;
    inputsHash: string;
    script: string;
}): Promise<string | undefined> {
    const { viewDirectory, graph, inputsHash, script } = options;
    const committed = await readViewFile({
        viewDirectory,
        name: GRAPH_JSON_FILE,
    });
    if (
        committed === undefined ||
        !isSameGraphJson({ committed, graph, inputsHash })
    ) {
        return GRAPH_JSON_FILE;
    }

    const html = renderPage(committed, script);

    return (await readViewFile({ viewDirectory, name: VIEW_HTML_FILE })) ===
        html
        ? undefined
        : VIEW_HTML_FILE;
}

/**
 * The text of `graph.json` to write: the committed one when it differs from the
 * new graph only in positions, so a rebuild on another machine changes nothing,
 * and otherwise a fresh layout.
 */
async function readGraphText(options: {
    viewDirectory: string;
    graph: GraphType;
    inputsHash: string;
}): Promise<string> {
    const { viewDirectory, graph, inputsHash } = options;
    const committed = await readViewFile({
        viewDirectory,
        name: GRAPH_JSON_FILE,
    });
    if (
        committed !== undefined &&
        isSameGraphJson({ committed, graph, inputsHash })
    ) {
        return committed;
    }

    // Loaded here, so only a real build loads Cytoscape.
    const { layoutGraph } =
        await import("../../graph/layout-graph/layout-graph.js");

    return formatGraphJson({ graph: layoutGraph(graph), inputsHash });
}

/** The page of a `graph.json`, always read from its text, so `build` and `--check` agree. */
function renderPage(graphText: string, script: string): string {
    return renderViewerHtml({
        graph: JSON.parse(graphText) as PositionedGraphType,
        script,
    });
}
