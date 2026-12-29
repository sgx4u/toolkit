import type { UsageGraphType } from "../usage-graph/usage-graph.type.js";

/**
 * The names a default export and its members also go by: `file#Button` and
 * `file#Button.render` for a default export declared as `Button`.
 */
export function listDefaultAliases(graph: UsageGraphType): Map<string, string> {
    const aliases = new Map<string, string>();
    for (const [id, { file, declaredName }] of graph.nodes) {
        if (declaredName === undefined) {
            continue;
        }

        aliases.set(`${file}#${declaredName}`, id);
        for (const member of graph.declarations.get(file) ?? []) {
            if (member.startsWith(`${id}.`)) {
                aliases.set(
                    `${file}#${declaredName}${member.slice(id.length)}`,
                    member,
                );
            }
        }
    }

    return aliases;
}
