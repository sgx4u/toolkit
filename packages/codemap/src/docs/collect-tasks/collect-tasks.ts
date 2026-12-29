import type { DocsFindingType } from "../find-doc-files/find-doc-files.type.js";
import type { DocType } from "../read-docs/read-docs.type.js";
import { listFrontmatterProblems } from "../validate-frontmatter/validate-frontmatter.js";
import type { TaskStatusType, TaskType } from "./collect-tasks.type.js";

/** The keys the blocks show; a problem in another key does not stop them. */
const BLOCK_KEYS: ReadonlySet<string> = new Set([
    "title",
    "status",
    "depends_on",
]);

/** Reads every task from its file. */
export function collectTasks(docs: readonly DocType[]): {
    tasks: TaskType[];
    findings: DocsFindingType[];
} {
    const tasks: TaskType[] = [];
    const findings: DocsFindingType[] = [];
    for (const doc of docs) {
        if (doc.kind !== "task") {
            continue;
        }

        const problems = listFrontmatterProblems(doc).filter(
            ({ key }) => key === undefined || BLOCK_KEYS.has(key),
        );
        if (doc.frontmatter.kind === "problem" || problems.length > 0) {
            findings.push(
                ...problems.map(({ message }) => ({ path: doc.path, message })),
            );
            continue;
        }

        const { title, status, depends_on, pr } = doc.frontmatter.values;
        tasks.push({
            id: `${doc.modulePath}/T-${doc.taskNumber}`,
            path: doc.path,
            modulePath: doc.modulePath,
            title: title as string,
            status: status as TaskStatusType,
            dependsOn: depends_on as string[],
            pullRequest:
                typeof pr === "number" || typeof pr === "string"
                    ? String(pr)
                    : undefined,
        });
    }

    return { tasks, findings };
}
