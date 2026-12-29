import path from "node:path";
import { escapeControls } from "../../utils/escape-controls.util.js";
import { loadConfig } from "../../config/load-config/load-config.js";
import type { CodemapConfigType } from "../../config/load-config/load-config.type.js";
import { extractProjectFacts } from "../../extract/extract-project-facts/extract-project-facts.js";
import { FOLDER_NODE_ID_PREFIX } from "../../constants/notes.constants.js";
import { classifyNotes } from "../../notes/classify-notes/classify-notes.js";
import { readNotes } from "../../notes/read-notes-directory/read-notes-directory.js";
import {
    buildOutlineTree,
    describeOutline,
    findFolder,
} from "../../query/build-outline/build-outline.js";
import type {
    OutlineEntryType,
    OutlineNodeType,
    OutlineTreeType,
} from "../../query/build-outline/build-outline.type.js";
import { findNodeId } from "../../query/find-node-id/find-node-id.js";
import type { CliCommandContextType } from "../command-registry/command-registry.type.js";
import type { ExitCodeType } from "../run-cli/run-cli.type.js";

type ArgumentsType =
    | {
          ok: true;
          names: string[];
          depth: number | undefined;
          isJson: boolean;
      }
    | { ok: false; error: string };

/**
 * Runs `codemap outline [<folder or file> …] [--depth <n>] [--json]`: prints
 * what is inside the project, a package, a folder or a file as a tree, with
 * the summaries of the notes, from the code as it is now.
 */
export async function runOutlineCommand(
    context: CliCommandContextType,
): Promise<ExitCodeType> {
    const { stdout, stderr, cwd, configPath } = context;
    const report = (message: string): void => {
        stderr.write(`codemap outline: ${escapeControls(message)}\n`);
    };
    const options = readArguments(context.argv);
    if (!options.ok) {
        report(options.error);
        return 2;
    }

    const config = await loadConfig({ configPath });
    const facts = extractProjectFacts(config, (message) => {
        report(`warning: ${message}`);
    });
    const tree = buildOutlineTree({ facts, packages: config.packages });

    const targets = new Map<string, OutlineNodeType>();
    for (const name of options.names) {
        const found = findTarget({ name, tree, root: config.root, cwd });
        if ("error" in found) {
            report(found.error);
            return 2;
        }

        targets.set(found.node.id, found.node);
    }

    if (targets.size === 0) {
        targets.set(tree.project.id, tree.project);
    }

    const entries = await describeTargets({
        targets: [...targets.values()],
        config,
        facts,
        depth: options.depth,
        isShort: !options.isJson,
    });
    stdout.write(
        options.isJson
            ? `${JSON.stringify({ entries }, null, 4)}\n`
            : entries.map(formatTarget).join("\n"),
    );

    return 0;
}

/**
 * Reads the names and options of `outline`, or says what is wrong with them.
 */
function readArguments(argv: readonly string[]): ArgumentsType {
    const names: string[] = [];
    let depth: number | undefined;
    let isJson = false;
    for (let index = 0; index < argv.length; index += 1) {
        const argument = argv[index] as string;
        let value: string | undefined;
        if (argument === "--json") {
            isJson = true;
            continue;
        } else if (argument === "--depth") {
            value = argv[index + 1] ?? "";
            index += 1;
        } else if (argument.startsWith("--depth=")) {
            value = argument.slice("--depth=".length);
        } else if (argument.startsWith("-") || argument === "") {
            return {
                ok: false,
                error: `unexpected argument "${argument}". It takes folders, files, --depth <n> and --json.`,
            };
        } else {
            names.push(argument);
            continue;
        }

        if (!/^\d+$/u.test(value) || Number(value) < 1) {
            return {
                ok: false,
                error: `--depth must be a whole number of at least 1, received "${value}".`,
            };
        }
        if (depth !== undefined) {
            return { ok: false, error: "--depth is given more than once." };
        }

        depth = Number(value);
    }

    return { ok: true, names, depth, isJson };
}

/** The node a typed name means: a package id, or a folder or file path. */
function findTarget(options: {
    name: string;
    tree: OutlineTreeType;
    root: string;
    cwd: string;
}): { node: OutlineNodeType } | { error: string } {
    const { tree, root, cwd } = options;
    let name = options.name;
    // `src/cart/` is the folder `src/cart`.
    while (name.length > 1 && (name.endsWith("/") || name.endsWith("\\"))) {
        name = name.slice(0, -1);
    }

    if (path.relative(root, path.resolve(cwd, name)) === "") {
        return { node: tree.project };
    }

    const packagePaths = new Map(
        tree.project.children.map((node) => [node.path, node]),
    );
    const folderPaths = new Set(tree.folders.keys());
    for (const packagePath of packagePaths.keys()) {
        const segments = packagePath.split("/");
        for (let end = 1; end < segments.length; end += 1) {
            folderPaths.add(segments.slice(0, end).join("/"));
        }
    }

    const found = findNodeId({
        name,
        ids: new Set([
            ...tree.packages.keys(),
            // The root package is matched above, as the project.
            ...[...packagePaths.keys()].filter((key) => key !== "."),
            ...folderPaths,
            ...tree.files.keys(),
        ]),
        root,
        cwd,
    });
    if (found.id === undefined) {
        return {
            error: `"${options.name}" matches no mapped file, folder or package. The closest: ${found.closest.join(", ")}`,
        };
    }

    const node =
        tree.packages.get(found.id) ??
        packagePaths.get(found.id) ??
        tree.files.get(found.id) ??
        findFolder(tree, found.id);

    return { node: node as OutlineNodeType };
}

/** Reads the notes and gives each target's entry. */
async function describeTargets(options: {
    targets: readonly OutlineNodeType[];
    config: CodemapConfigType;
    facts: ReturnType<typeof extractProjectFacts>;
    depth: number | undefined;
    isShort: boolean;
}): Promise<OutlineEntryType[]> {
    const { targets, config, facts, depth, isShort } = options;
    const notes = await readNotes(config.out.notes);
    const report = classifyNotes({
        facts,
        notes,
        requiredKinds: config.require.summary,
        packagePaths: config.packages.map(
            (sourcePackage) => sourcePackage.path,
        ),
    });

    return targets.map((target) =>
        describeOutline(target, {
            depth,
            isNamedFile: target.kind === "file",
            notes,
            report,
            isShort,
        }),
    );
}

/** A target as plain text: a heading, its note and what is in it. */
function formatTarget(entry: OutlineEntryType): string {
    const lines = [
        `codemap outline: ${toLabel(entry, "")}`,
        ...formatNote(entry).map((note) => `    ${note}`),
        ...formatContents(entry, "    "),
    ];

    return lines.map((line) => `${escapeControls(line)}\n`).join("");
}

/** How an entry is named: its path or package id, or `project`. */
function toLabel(entry: OutlineEntryType, folderEnd: string): string {
    if (entry.kind === "project") {
        return "project";
    }

    return entry.kind === "folder"
        ? `${entry.id.slice(FOLDER_NODE_ID_PREFIX.length)}${folderEnd}`
        : entry.id;
}

/** The summary and why it needs attention, as one line or none. */
function formatNote({ summary, attention }: OutlineEntryType): string[] {
    const mark =
        attention.length === 0
            ? ""
            : `(needs attention: ${attention.join(", ")})`;
    const text = [summary, mark].filter((part) => part !== "").join(" ");

    return text === "" ? [] : [text];
}

/** The lines of what is in an entry, and of what was left out of it. */
function formatContents(entry: OutlineEntryType, indent: string): string[] {
    const lines = entry.entries.flatMap((child) => formatEntry(child, indent));
    if (entry.hidden > 0) {
        lines.push(
            `${indent}(${entry.hidden} ${entry.hidden === 1 ? "entry" : "entries"} hidden)`,
        );
    }
    if (entry.notExported > 0) {
        lines.push(`${indent}(${entry.notExported} not exported hidden)`);
    }

    return lines;
}

/** The lines of one entry of the tree, with what is inside it. */
function formatEntry(entry: OutlineEntryType, indent: string): string[] {
    const inner = `${indent}    `;
    const note = formatNote(entry);

    if (entry.signature === undefined) {
        const label = toLabel(entry, "/");
        const [text] = note;
        return [
            `${indent}${label}${text === undefined ? "" : `${entry.summary === "" ? " " : ": "}${text}`}`,
            ...formatContents(entry, inner),
        ];
    }

    const exported = entry.exported === true ? ", exported" : "";

    return [
        `${indent}${entry.signature}  ${entry.kind}${exported}, :${entry.line}`,
        ...note.map((text) => `${inner}${text}`),
        ...formatContents(entry, inner),
    ];
}
