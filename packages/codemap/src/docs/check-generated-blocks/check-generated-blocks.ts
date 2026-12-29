import { formatUnifiedDiff } from "@sgx4u/code";
import { collectTasks } from "../collect-tasks/collect-tasks.js";
import type { DocsFindingType } from "../find-doc-files/find-doc-files.type.js";
import type { DocType } from "../read-docs/read-docs.type.js";
import { renderBlocks } from "../render-blocks/render-blocks.js";
import {
    describeMissingMarkers,
    findBlock,
    wrapBlock,
} from "../replace-block/replace-block.js";
import { lineNumberAt } from "../../utils/line-number.util.js";

/**
 * Checks that every generated block has its markers and holds exactly what
 * `codemap tasks` would write.
 */
export function checkGeneratedBlocks(options: {
    docs: readonly DocType[];
    repositoryUrl: string | undefined;
    docsOption?: string | undefined;
}): DocsFindingType[] {
    const { docs, repositoryUrl, docsOption = "" } = options;
    const { tasks, findings: taskFindings } = collectTasks(docs);
    const textByPath = new Map(docs.map(({ path, text }) => [path, text]));

    return renderBlocks({ docs, tasks, repositoryUrl }).flatMap(
        ({ path, name, content }): DocsFindingType[] => {
            const text = textByPath.get(path) as string;
            const place = findBlock(text, name);
            if (place === undefined) {
                return [{ path, message: describeMissingMarkers(name) }];
            }

            const current = text.slice(place.start, place.end);
            const expected = wrapBlock(content);
            if (taskFindings.length > 0 || current === expected) {
                return [];
            }

            return [
                {
                    path,
                    line: lineNumberAt(text, place.start),
                    ...describeDifference({
                        current,
                        expected,
                        name,
                        path,
                        docsOption,
                    }),
                },
            ];
        },
    );
}

/** Says which tasks of an old block differ, with a diff. */
function describeDifference(options: {
    current: string;
    expected: string;
    name: string;
    path: string;
    docsOption: string;
}): Pick<DocsFindingType, "message" | "details"> {
    const { current, expected, name, path, docsOption } = options;
    const diff = formatUnifiedDiff({
        first: toComparableText(current),
        second: toComparableText(expected),
        firstName: `${path} (${name})`,
        secondName: "codemap tasks",
        contextLines: 1,
    });
    const details = diff === "" ? [] : diff.trimEnd().split("\n");

    const ids = new Set(
        details
            .slice(2)
            .filter((line) => /^[+-]/u.test(line))
            // The first link of a row is its task.
            .flatMap(
                (line) => /\[([a-z0-9/-]+\/T-\d{3})\]/u.exec(line)?.[1] ?? [],
            ),
    );

    const place = ids.size === 0 ? "" : ` at ${[...ids].join(", ")}`;

    return {
        message: `the generated block "${name}" is out of date${details.length === 0 ? " in its spacing only" : place}; run codemap tasks${docsOption}`,
        ...(details.length === 0 ? {} : { details }),
    };
}

/** The text without the padding of table cells, so one longer cell does not change every row. */
function toComparableText(block: string): string {
    const lines = block
        .trim()
        .split("\n")
        .map((line) =>
            line.trim().replaceAll(/ {2,}/gu, " ").replaceAll(/-{3,}/gu, "---"),
        );

    return `${lines.join("\n")}\n`;
}
