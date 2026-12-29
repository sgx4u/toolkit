import path from "node:path";
import { DEFAULT_DOCS_PATH } from "../../constants/docs.constants.js";
import type { DocsFindingType } from "../../docs/find-doc-files/find-doc-files.type.js";
import { isDirectory } from "../../utils/file-system.util.js";
import type { CliCommandContextType } from "../command-registry/command-registry.type.js";
import type { DocsFolderType } from "./resolve-docs-folder.type.js";

/**
 * Finds the docs folder a command works on from its arguments: `docs`, or the
 * folder `--docs` names.
 */
export async function resolveDocsFolder(
    commandName: string,
    context: CliCommandContextType,
): Promise<DocsFolderType | undefined> {
    const { argv, stderr, cwd } = context;
    const argument = parseDocsArgument(argv);
    if (argument === undefined) {
        stderr.write(
            `codemap ${commandName}: unexpected arguments "${argv.join(" ")}". It takes --docs <folder>.\n`,
        );
        return undefined;
    }

    const docsPath = argument.path ?? DEFAULT_DOCS_PATH;
    const directory = path.resolve(cwd, docsPath);
    if (!(await isDirectory(path.join(directory, "brain")))) {
        stderr.write(
            `codemap ${commandName}: ${docsPath} has no brain/ folder, so it holds no docs. Name the docs folder with --docs <folder>.\n`,
        );
        return undefined;
    }

    return {
        directory,
        shownPath: path.relative(cwd, directory).split(path.sep).join("/"),
        isNamed: argument.path !== undefined,
    };
}

/**
 * Formats a finding as an indented line, `path: message` or `path:line:
 * message`, with the path from the working folder, and its details below it.
 */
export function formatDocsFinding(
    folder: DocsFolderType,
    finding: DocsFindingType,
): string {
    const { path: filePath, line, message, details = [] } = finding;

    return [
        `${formatDocPath(folder, filePath)}${line === undefined ? "" : `:${line}`}: ${message}`,
        ...details.map((detail) => `    ${detail}`),
    ]
        .map((text) => `    ${text}\n`)
        .join("");
}

/** The path of a page from the working folder. */
export function formatDocPath(folder: DocsFolderType, docPath: string): string {
    return folder.shownPath === "" ? docPath : `${folder.shownPath}/${docPath}`;
}

/** The folder `--docs` names, no path without it, or `undefined` when the arguments are wrong. */
function parseDocsArgument(
    argv: readonly string[],
): { path?: string } | undefined {
    const [first, second, ...rest] = argv;
    if (first === undefined) {
        return {};
    }

    const value =
        first === "--docs" && rest.length === 0
            ? second
            : first.startsWith("--docs=") && second === undefined
              ? first.slice("--docs=".length)
              : undefined;

    return value === undefined || value === "" ? undefined : { path: value };
}
