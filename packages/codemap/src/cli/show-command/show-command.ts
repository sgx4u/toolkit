import { escapeControls } from "../../utils/escape-controls.util.js";
import type { CodemapConfigType } from "../../config/load-config/load-config.type.js";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { classifyNotes } from "../../notes/classify-notes/classify-notes.js";
import { readNotes } from "../../notes/read-notes-directory/read-notes-directory.js";
import type { NoteEntryType } from "../../notes/read-notes-file/read-notes-file.type.js";
import { openQuery } from "../../query/open-query/open-query.js";
import {
    compareLinks,
    listDependents,
    listGroup,
} from "../../query/usage-graph/usage-graph.js";
import type {
    UsageGraphType,
    UsageLinkType,
    UsageNodeType,
} from "../../query/usage-graph/usage-graph.type.js";
import { toOneLine } from "../../utils/to-one-line.util.js";
import type { CliCommandContextType } from "../command-registry/command-registry.type.js";
import type { ExitCodeType } from "../run-cli/run-cli.type.js";

/** A use as `show` prints it. */
type ShownLinkType = UsageLinkType & { kind: UsageNodeType["kind"] };

/** What a note says, without the hashes it was reviewed against. */
type ShownNoteType = Omit<NoteEntryType, "reviewed">;

/** What `show` prints about one node. */
type ShownNodeType = {
    id: string;
    kind: UsageNodeType["kind"];
    file: string;
    line: number;
    /** `null` for a file, which is not exported or kept inside. */
    exported: boolean | null;

    /** `null` when nobody wrote one. */
    note: ShownNoteType | null;

    /** Why the note is missing or stale; empty when it is neither. */
    attention: string[];

    uses: ShownLinkType[];
    usedBy: ShownLinkType[];
};

/**
 * Runs `codemap show <id or path> [--json]`: prints what one file or
 * declaration is, where it is, its note, what it uses and what uses it, from
 * the code as it is now.
 */
export async function runShowCommand(
    context: CliCommandContextType,
): Promise<ExitCodeType> {
    const query = await openQuery("show", context);
    if (query === undefined) {
        return 2;
    }

    const { config, facts, graph, targets, isJson } = query;
    const id = targets[0] as string;
    const node = describeNode({
        id,
        graph,
        ...(await readNote({ id, config, facts })),
    });

    context.stdout.write(
        isJson ? `${JSON.stringify(node, null, 4)}\n` : formatNode(node),
    );

    return 0;
}

/** The note on a node, and why it needs attention. */
async function readNote(options: {
    id: string;
    config: CodemapConfigType;
    facts: readonly FileFactsType[];
}): Promise<{ note: ShownNoteType | null; attention: string[] }> {
    const { id, config, facts } = options;
    const notes = await readNotes(config.out.notes);
    const entry = notes
        .flatMap((file) =>
            file.kind !== "file"
                ? []
                : file.file === id
                  ? [file.fileEntry]
                  : [file.nodes.get(id)],
        )
        .find((found) => found !== undefined);
    const report = classifyNotes({
        facts,
        notes,
        requiredKinds: config.require.summary,
    });
    const attention = [...report.missing, ...report.stale]
        .filter((issue) => issue.id === id)
        .map((issue) => issue.reason);

    if (entry === undefined) {
        return { note: null, attention };
    }

    const { summary, inputs, outputs, rules } = entry;

    return { note: { summary, inputs, outputs, rules }, attention };
}

/**
 * Collects what `show` prints of one node. The links of what it holds count as
 * its own.
 */
function describeNode(options: {
    id: string;
    graph: UsageGraphType;
    note: ShownNoteType | null;
    attention: string[];
}): ShownNodeType {
    const { id, graph, note, attention } = options;
    const { kind, file, line, exported } = graph.nodes.get(id) as UsageNodeType;
    const group = listGroup(graph, id);
    const members = new Set(group);

    // The links that leave the node and what it holds, each one once.
    const collect = (
        list: (member: string) => readonly UsageLinkType[],
    ): ShownLinkType[] => {
        const links = new Map<string, ShownLinkType>();
        for (const link of group.flatMap((member) => [...list(member)])) {
            if (!members.has(link.id)) {
                links.set(`${link.id}\u0000${link.rel}`, {
                    ...link,
                    kind: (graph.nodes.get(link.id) as UsageNodeType).kind,
                });
            }
        }

        return [...links.values()].sort(compareLinks) as ShownLinkType[];
    };

    return {
        id,
        kind,
        file,
        line,
        exported: exported ?? null,
        note,
        attention,
        uses: collect((member) => graph.uses.get(member) ?? []),
        usedBy: collect((member) => listDependents(graph, member)),
    };
}

/** The plain text `show` prints. */
function formatNode(node: ShownNodeType): string {
    const { id, kind, file, line, exported, note, attention } = node;
    const lines = [
        `codemap show: ${id}`,
        `    ${kind}${exported === true ? ", exported" : ""}`,
        `    ${file}:${line}`,
    ];
    if (note !== null && note.summary !== "") {
        lines.push(`    Summary: ${toOneLine(note.summary)}`);
    }
    if (note !== null && note.rules.length > 0) {
        lines.push(
            "    Rules:",
            ...note.rules.map((rule) => `        ${toOneLine(rule)}`),
        );
    }
    if (note !== null && Object.keys(note.inputs).length > 0) {
        lines.push(
            "    Inputs:",
            ...Object.entries(note.inputs).map(
                ([name, text]) => `        ${name}: ${toOneLine(text)}`,
            ),
        );
    }
    if (note !== null && note.outputs !== "") {
        lines.push(`    Outputs: ${toOneLine(note.outputs)}`);
    }
    if (attention.length > 0) {
        lines.push(`    Note needs attention: ${attention.join(", ")}`);
    } else if (note === null) {
        lines.push("    Note: none");
    }

    lines.push(
        ...formatLinks("Uses", node.uses),
        ...formatLinks("Used by", node.usedBy),
    );

    return lines.map((text) => `${escapeControls(text)}\n`).join("");
}

/** A heading with the number of links, then a line for each. */
function formatLinks(title: string, links: readonly ShownLinkType[]): string[] {
    return [
        `    ${title} (${links.length}):`,
        ...links.map(({ id, kind, rel }) => `        ${id} (${kind}, ${rel})`),
    ];
}
