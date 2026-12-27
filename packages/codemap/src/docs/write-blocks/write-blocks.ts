import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { collectTasks } from "../collect-tasks/collect-tasks.js";
import type { DocsFindingType } from "../find-doc-files/find-doc-files.type.js";
import { readDocs } from "../read-docs/read-docs.js";
import { readRepositoryUrl } from "../read-repository-url/read-repository-url.js";
import { renderBlocks } from "../render-blocks/render-blocks.js";
import {
    describeMissingMarkers,
    replaceBlock,
} from "../replace-block/replace-block.js";
import type { WriteBlocksResultType } from "./write-blocks.type.js";

/**
 * Brings every generated block up to date with the task files, and writes only
 * the pages that change.
 */
export async function writeBlocks(
    docsDirectory: string,
): Promise<WriteBlocksResultType> {
    const { docs, findings: layoutFindings } = await readDocs(docsDirectory);
    const { tasks, findings: taskFindings } = collectTasks(docs);
    const findings: DocsFindingType[] = [...layoutFindings, ...taskFindings];

    const blocks = renderBlocks({
        docs,
        tasks,
        repositoryUrl: await readRepositoryUrl(docsDirectory),
    });

    const edits: { path: string; filePath: string; text: string }[] = [];
    for (const { path: docPath, name, content } of blocks) {
        const filePath = path.join(docsDirectory, ...docPath.split("/"));
        // The page as written: outside the markers every byte stays.
        const current = await readFile(filePath, "utf8");
        const text = replaceBlock({ text: current, name, content });
        if (text === undefined) {
            findings.push({
                path: docPath,
                message: describeMissingMarkers(name),
            });
        } else if (text !== current) {
            edits.push({ path: docPath, filePath, text });
        }
    }

    if (findings.length > 0) {
        return { kind: "blocked", findings };
    }

    for (const { filePath, text } of edits) {
        await writeFile(filePath, text);
    }

    return {
        kind: "written",
        changed: edits.map((edit) => edit.path),
        blocks: blocks.length,
    };
}
