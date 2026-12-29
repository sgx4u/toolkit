import { loadConfig } from "../../config/load-config/load-config.js";
import { extractProjectFacts } from "../../extract/extract-project-facts/extract-project-facts.js";
import type { CliCommandContextType } from "../../cli/command-registry/command-registry.type.js";
import { escapeControls } from "../../utils/escape-controls.util.js";
import { findNodeId } from "../find-node-id/find-node-id.js";
import { listDefaultAliases } from "../list-default-aliases/list-default-aliases.js";
import { buildUsageGraph } from "../usage-graph/usage-graph.js";
import type { QueryType } from "./open-query.type.js";

/**
 * Reads the arguments of `show` or `impact` and the code they ask about. It
 * writes what is wrong to `stderr` and gives `undefined` for a bad argument or
 * an unknown name.
 * @throws {CodemapConfigError} When the config or a tsconfig is bad.
 */
export async function openQuery(
    commandName: "show" | "impact",
    context: CliCommandContextType,
): Promise<QueryType | undefined> {
    const { argv, stderr, cwd, configPath } = context;
    const names = argv.filter((argument) => argument !== "--json");
    const fail = (message: string): undefined => {
        stderr.write(`codemap ${commandName}: ${escapeControls(message)}\n`);
    };

    const option = names.find((name) => name.startsWith("-"));
    if (option !== undefined) {
        return fail(`unexpected argument "${option}". It takes --json.`);
    }
    if (names.length === 0 || (commandName === "show" && names.length > 1)) {
        return fail(
            commandName === "show"
                ? "it takes one id or file path."
                : "it takes at least one id or file path.",
        );
    }

    const config = await loadConfig({ configPath });
    const facts = extractProjectFacts(config, (message) => {
        stderr.write(
            `codemap ${commandName}: warning: ${escapeControls(message)}\n`,
        );
    });
    const graph = buildUsageGraph(facts);
    const ids = new Set(graph.nodes.keys());

    const aliases = listDefaultAliases(graph);
    const targets = new Set<string>();
    for (const name of names) {
        const found = findNodeId({
            name,
            ids,
            root: config.root,
            cwd,
            aliases,
        });
        if (found.id === undefined) {
            const closest = found.closest.join(", ");
            return fail(`unknown name "${name}". The closest ids: ${closest}`);
        }

        targets.add(found.id);
    }

    return {
        config,
        facts,
        graph,
        targets: [...targets],
        isJson: names.length !== argv.length,
    };
}
