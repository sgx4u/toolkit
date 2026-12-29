import { escapeControls } from "../../utils/escape-controls.util.js";
import { listImpact } from "../../query/list-impact/list-impact.js";
import { openQuery } from "../../query/open-query/open-query.js";
import type { UsageNodeType } from "../../query/usage-graph/usage-graph.type.js";
import type { CliCommandContextType } from "../command-registry/command-registry.type.js";
import type { ExitCodeType } from "../run-cli/run-cli.type.js";

/**
 * Runs `codemap impact <id or path...> [--json]`: prints everything that
 * depends on the given nodes or files, with its distance, from the code as it
 * is now.
 */
export async function runImpactCommand(
    context: CliCommandContextType,
): Promise<ExitCodeType> {
    const query = await openQuery("impact", context);
    if (query === undefined) {
        return 2;
    }

    const { graph, targets, isJson } = query;
    const dependents = listImpact(graph, targets).map((impact) => {
        const { kind, file, line } = graph.nodes.get(
            impact.id,
        ) as UsageNodeType;

        return { ...impact, kind, file, line };
    });

    if (isJson) {
        context.stdout.write(
            `${JSON.stringify({ targets, dependents }, null, 4)}\n`,
        );
        return 0;
    }

    const count = `${dependents.length} ${dependents.length === 1 ? "dependent" : "dependents"}`;
    context.stdout.write(
        [
            `codemap impact: ${count} of ${escapeControls(targets.join(", "))}.\n`,
            ...dependents.map(
                ({ distance, id, kind, file, line, rel, through }) =>
                    `    ${distance}  ${escapeControls(id)} (${kind}, ${escapeControls(file)}:${line}, ${rel} ${escapeControls(through)})\n`,
            ),
        ].join(""),
    );

    return 0;
}
