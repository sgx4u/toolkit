import type { DocReferencesType } from "../collect-references/collect-references.type.js";
import type { DocsFindingType } from "../find-doc-files/find-doc-files.type.js";
import { findCycles } from "../find-cycles/find-cycles.js";
import type { GraphIdsType } from "../read-graph-ids/read-graph-ids.type.js";

/**
 * Checks that what tasks and module READMEs point at is real: `depends_on`
 * names existing tasks without a cycle, every `links` path exists, and every
 * `graph` id is in the facts or notes.
 */
export async function checkReferences(options: {
    references: readonly DocReferencesType[];
    pathExists: (relativePath: string) => Promise<boolean>;
    graphIds: GraphIdsType;
}): Promise<{ findings: DocsFindingType[]; notices: string[] }> {
    const { references, pathExists, graphIds } = options;
    const graph = checkGraphIds(references, graphIds);

    return {
        findings: [
            ...checkDependencies(references),
            ...(await checkLinks(references, pathExists)),
            ...graph.findings,
        ],
        notices: graph.notices,
    };
}

/** Finds the `graph` ids the map lacks, and says which could not be checked. */
function checkGraphIds(
    references: readonly DocReferencesType[],
    graphIds: GraphIdsType,
): { findings: DocsFindingType[]; notices: string[] } {
    const { ids, packagePaths } = graphIds;
    const used = references.flatMap(({ path, graph }) =>
        graph.map((id) => ({ path, id })),
    );
    if (used.length === 0) {
        return { findings: [], notices: [] };
    }
    if (ids.size === 0) {
        return {
            findings: [],
            notices: [
                "graph ids were not checked, because there are no facts yet",
            ],
        };
    }

    const unknown = used.filter(({ id }) => !ids.has(id));
    const missing = unknown.filter(({ id }) =>
        isInMappedCode(id, packagePaths),
    );
    const skipped = unknown.length - missing.length;

    return {
        findings: missing.map(({ path, id }) => ({
            path,
            message: `"graph" names ${id}, which is in neither the facts nor the notes`,
        })),
        notices:
            skipped === 0
                ? []
                : [
                      `${skipped} graph ${skipped === 1 ? "id was" : "ids were"} not checked, because the config maps no package there`,
                  ],
    };
}

/** Finds the `depends_on` ids without a task, and the circles they make. */
function checkDependencies(
    references: readonly DocReferencesType[],
): DocsFindingType[] {
    const tasks = new Map(
        references.flatMap((reference) =>
            reference.taskId === undefined
                ? []
                : [[reference.taskId, reference] as const],
        ),
    );

    const missing = references.flatMap(({ path, dependsOn }) =>
        dependsOn
            .filter((id) => !tasks.has(id))
            .map((id) => ({
                path,
                message: `"depends_on" names ${id}, and there is no such task`,
            })),
    );

    const cycles = findCycles(
        new Map([...tasks].map(([id, task]) => [id, task.dependsOn])),
    );

    return [
        ...missing,
        ...cycles.map((cycle) => ({
            path: (tasks.get(cycle[0] as string) as DocReferencesType).path,
            message: `"depends_on" goes round in a circle: ${cycle.join(" → ")}`,
        })),
    ];
}

/** Finds the `links` paths that do not exist in the docs folder. */
async function checkLinks(
    references: readonly DocReferencesType[],
    pathExists: (relativePath: string) => Promise<boolean>,
): Promise<DocsFindingType[]> {
    const findings: DocsFindingType[] = [];
    for (const { path, links } of references) {
        for (const link of links) {
            const [file = ""] = link.split("#");
            if (file === "" || !(await pathExists(file))) {
                findings.push({
                    path,
                    message: `"links" names ${link}, which does not exist in the docs folder`,
                });
            }
        }
    }

    return findings;
}

/** Whether an id belongs to code the map covers, so it must be in the facts. */
function isInMappedCode(
    id: string,
    packagePaths: readonly string[] | undefined,
): boolean {
    if (packagePaths === undefined || /^(?:project|pkg|route):/u.test(id)) {
        return true;
    }

    const [path = ""] = id.replace(/^dir:/u, "").split("#");

    return packagePaths.some(
        (folder) =>
            folder === "." || path === folder || path.startsWith(`${folder}/`),
    );
}
