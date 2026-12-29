import { createLimiter } from "@sgx4u/async";
import { isGitIgnored, createGlobMatcher, splitGlob } from "@sgx4u/code";
import type { Dirent } from "node:fs";
import {
    lstat,
    opendir,
    readdir,
    readFile,
    realpath,
    stat,
} from "node:fs/promises";
import path from "node:path";
import { findUp } from "../find-up/find-up.js";
import { hasCode } from "../utils/error.util.js";
import { toAbsolutePath } from "../utils/follow-links.util.js";
import type { FindFilesArgumentsType } from "./find-files.type.js";

/** How many folders are read at once. */
const concurrentReads = 16;

/** A folder still to be read. */
type FolderType = {
    /** The names from `directory` down to the folder. */
    names: string[];
    /** The `.gitignore` rules that reach the folder, as one text. */
    rules: string;
    /** The place in the list of the last `!folder/**` glob that holds it. */
    excludedAt: number;
};

/** What the folders a search reads depend on. */
type PlanType = {
    matches: (file: string) => boolean;
    /** The folder's `excludedAt`, or `undefined` when it is not to be read. */
    enter: (names: string[], excludedAbove: number) => number | undefined;
};

/** What `.gitignore` means for one search. */
type GitType = {
    /** The names from the top of the repository down to `directory`. */
    names: string[];
    /** The rules of the folders above `directory`, outermost first. */
    rules: string;
};

/**
 * Lists the files below a folder that match a glob.
 *
 * The result holds files only, as paths relative to `directory` with `/`,
 * sorted by code unit. The glob syntax is that of `matchesGlob` of
 * `@sgx4u/code`. Names that start with `.` are left out unless `dot` is
 * `true` or the glob writes the dot. A list of only `!` globs takes files away
 * from `**`. A symbolic link to a file is listed. A link to a
 * folder is not entered, so there are no circles, and a link that leads
 * nowhere is left out.
 *
 * Folders that can hold no match are not read: those outside the folder the
 * glob starts in, those deeper than a glob without `**` reaches, and those of a
 * `!folder/**` glob unless a later glob can match below them: `**\/*.md` there
 * has `node_modules` read again, `bin/cli` does not. A folder left unread for
 * such an exclusion also loses the hidden files the exclusion does not match.
 *
 * With `usesGitIgnore`, `.gitignore` files are read in every folder entered,
 * and in the folders above up to the nearest one that holds `.git`, those
 * above the real folder when `directory` leads through a link. A
 * `directory` that is itself ignored gives an empty list. Rules compare without
 * case on Windows and macOS. `.git/info/exclude` and the global ignore file are
 * not read, a repository inside the folder is a plain folder, and files that
 * git already tracks are not known to be tracked.
 *
 * A folder that vanishes during the search is skipped.
 *
 * @returns The paths of the files.
 * @throws As a rejection, a `RangeError` for a glob that is absolute or starts with `../`, the reason of `signal`, or Node's own error with its `code`, such as `ENOENT` for a missing `directory` or `EACCES` for a folder that cannot be read.
 * @decision A list of only `!` globs starts from `**`, so `dot` decides about hidden files, where `matchesGlob` starts from every file.
 * @example
 * await findFiles({ directory: "app", pattern: ["**\/*.ts", "!**\/*.test.ts"] }) // ["index.ts", "ui/a.ts"]
 * await findFiles({ usesGitIgnore: true }) // ["index.ts"], with dist/ ignored
 * @see {@link findUp} Searches upwards for one name.
 */
export async function findFiles({
    directory = process.cwd(),
    pattern = "**",
    dot = false,
    ignoreCase = false,
    usesGitIgnore = false,
    signal,
}: FindFilesArgumentsType = {}): Promise<string[]> {
    const given = typeof pattern === "string" ? [pattern] : pattern;
    // Exclusions alone take files away from the default.
    const isOnlyExclusions =
        given.length > 0 && given.every((glob) => readGlob(glob).isExclusion);
    const plan = createPlan(isOnlyExclusions ? ["**", ...given] : given, {
        dot,
        ignoreCase,
    });
    signal?.throwIfAborted();
    const root = path.resolve(toAbsolutePath(directory));
    const outer = usesGitIgnore ? await readOuterRules(root) : undefined;
    if (outer === null) {
        // A missing directory is an error, also when the rules ignore it.
        await (await opendir(root)).close();

        return [];
    }

    // Typed on its own, so the function below sees that it is not `null`.
    const git: GitType | undefined = outer;

    const found: string[] = [];
    const limiter = createLimiter({ concurrency: concurrentReads });
    let failure: { error: unknown } | undefined;
    let level: FolderType[] = [
        { names: [], rules: git?.rules ?? "", excludedAt: -1 },
    ];
    while (level.length > 0 && failure === undefined) {
        const next: FolderType[] = [];
        await Promise.all(
            level.map((folder) =>
                limiter({
                    run: async () => {
                        if (failure !== undefined) return;
                        try {
                            signal?.throwIfAborted();
                            await readFolder(folder, next);
                        } catch (error) {
                            failure ??= { error };
                        }
                    },
                }),
            ),
        );
        level = next;
    }

    if (failure !== undefined) throw failure.error;
    signal?.throwIfAborted();

    return found.sort();

    /** Lists the files of one folder and queues the folders to read next. */
    async function readFolder(
        { names, rules, excludedAt }: FolderType,
        next: FolderType[],
    ): Promise<void> {
        const folder = path.join(root, ...names);
        let entries: Dirent[];
        try {
            entries = await readdir(folder, { withFileTypes: true });
        } catch (error) {
            const isGone = hasCode(error, "ENOENT", "ENOTDIR");
            if (isGone && names.length > 0) return;
            throw error;
        }

        let ownRules = rules;
        if (git !== undefined) {
            const file = entries.find(
                (entry) => entry.name === ".gitignore" && entry.isFile(),
            );
            if (file !== undefined) {
                ownRules += await readRules(folder, [...git.names, ...names]);
            }
        }

        for (const entry of entries) {
            if (git !== undefined && entry.name === ".git") continue;
            const childNames = [...names, entry.name];
            const isFolder = entry.isDirectory();
            const relative = childNames.join("/");
            const childExcludedAt = isFolder
                ? plan.enter(childNames, excludedAt)
                : undefined;
            if (
                isFolder
                    ? childExcludedAt === undefined
                    : !plan.matches(relative)
            ) {
                continue;
            }
            if (
                git !== undefined &&
                ownRules !== "" &&
                isIgnored([...git.names, ...childNames], isFolder, ownRules)
            ) {
                continue;
            }
            if (childExcludedAt !== undefined) {
                next.push({
                    names: childNames,
                    rules: ownRules,
                    excludedAt: childExcludedAt,
                });
            } else if (
                entry.isFile() ||
                (entry.isSymbolicLink() &&
                    (await leadsToFile(path.join(folder, entry.name))))
            ) {
                found.push(relative);
            }
        }
    }
}

/** Reads the globs once: which files match and which folders can hold one. */
function createPlan(
    patterns: readonly string[],
    options: { dot: boolean; ignoreCase: boolean },
): PlanType {
    const globs = patterns.map(readGlob);
    const matches = createGlobMatcher({ pattern: patterns, ...options });
    const reaches = globs.flatMap(({ text, isExclusion }, index) => {
        if (isExclusion) return [];

        return {
            index,
            base: splitGlob(text).base.split("/").filter(Boolean),
            // Braces and stars beside each other can spell `**`.
            depth: /\*\*|\*[{},]|[{},]\*/u.test(text)
                ? Number.POSITIVE_INFINITY
                : text.split("/").length,
        };
    });
    const writesDot = globs.some(
        ({ text, isExclusion }) =>
            !isExclusion && /(?:^|[/{},()|])(?:\\?\.|\[)/u.test(text),
    );
    const exclusions = globs.flatMap(({ text, isExclusion }, index) => {
        if (!isExclusion || !text.endsWith("/**")) return [];
        // `./` keeps a `!` that starts the folder's name plain text.
        const folder = `./${text.slice(0, -3)}`;

        return {
            index,
            holds: createGlobMatcher({ pattern: folder, ...options }),
        };
    });
    const fold = options.ignoreCase
        ? (name: string) => name.toUpperCase()
        : (name: string) => name;

    return {
        matches,
        enter(names, excludedAbove) {
            const name = names.at(-1) as string;
            const isHidden = name.startsWith(".") && !options.dot;
            if (isHidden && !writesDot) return undefined;
            const relative = names.join("/");
            let excludedAt = excludedAbove;
            for (const { index, holds } of exclusions) {
                if (index > excludedAt && holds(relative)) excludedAt = index;
            }

            // Only the globs after that exclusion can add a file below.
            const canHold = reaches.some(
                ({ index, base, depth }) =>
                    index > excludedAt &&
                    names.length < depth &&
                    base
                        .slice(0, names.length)
                        .every(
                            (part, place) =>
                                fold(part) === fold(names[place] as string),
                        ),
            );

            return canHold ? excludedAt : undefined;
        },
    };
}

/** A glob without its `!` marks and leading `./`, checked to stay inside. */
function readGlob(pattern: string): { text: string; isExclusion: boolean } {
    let marks = 0;
    // `!(` opens a group and excludes nothing.
    while (pattern[marks] === "!" && pattern[marks + 1] !== "(") marks += 1;
    let text = pattern.slice(marks);
    while (text.startsWith("./")) text = text.slice(2);
    const isDrivePath =
        process.platform === "win32" && /^[A-Za-z]:\//u.test(text);
    if (text.startsWith("/") || text.startsWith("../") || isDrivePath) {
        throw new RangeError(
            `findFiles: pattern must be relative and stay inside directory, received ${pattern}`,
        );
    }

    return { text, isExclusion: marks % 2 === 1 };
}

/**
 * The rules that reach `root` from the folders above it in its repository, or
 * `null` when they ignore `root` itself.
 */
async function readOuterRules(root: string): Promise<GitType | null> {
    // As git does, read the rules above the folder a linked `root` leads to. A
    // missing one is reported by the search.
    const real = await realpath(root).catch(() => root);
    const marker = await findUp({ name: ".git", directory: real });
    const top = marker === undefined ? real : path.dirname(marker);
    const names = path.relative(top, real).split(path.sep).filter(Boolean);
    let rules = "";
    for (let depth = 0; depth < names.length; depth += 1) {
        const above = names.slice(0, depth);
        rules += await readRules(path.join(top, ...above), above);
        if (isIgnored(names.slice(0, depth + 1), true, rules)) return null;
    }

    return { names, rules };
}

/**
 * The rules of the `.gitignore` in `folder`, written as rules of the top
 * folder, or `""` without a plain file of that name. `names` lead from the top
 * to `folder`.
 */
async function readRules(folder: string, names: string[]): Promise<string> {
    const file = path.join(folder, ".gitignore");
    let text: string;
    try {
        // Git does not follow a `.gitignore` that is a symbolic link.
        if (!(await lstat(file)).isFile()) return "";
        text = await readFile(file, "utf8");
    } catch (error) {
        if (hasCode(error, "ENOENT", "ENOTDIR")) return "";
        throw error;
    }

    const prefix = names
        .map((name) =>
            name.replace(/[\\*?[\]!# ]/gu, "\\$&").replace(/[\r\n]/gu, "?"),
        )
        .join("/");

    return text
        .replace(/^\uFEFF/u, "")
        .split("\n")
        .map((line) => moveRule(line.replace(/\r$/u, ""), prefix))
        .filter(Boolean)
        .map((rule) => `${rule}\n`)
        .join("");
}

/**
 * One rule line of the folder `prefix` as a rule of the top folder, or `""`
 * for a line that holds no rule.
 */
function moveRule(line: string, prefix: string): string {
    if (line.startsWith("#")) return "";
    if (prefix === "") return line;
    const mark = line.startsWith("!") ? "!" : "";
    const body = trimTrailingSpaces(line.slice(mark.length));
    // Without a `/` before its end, a rule matches a name at every depth.
    const isAnchored = body.slice(0, -1).includes("/");
    const rest = body.startsWith("/") ? body.slice(1) : body;
    if (rest === "") return "";

    return `${mark}${prefix}/${isAnchored ? "" : "**/"}${rest}`;
}

/** `text` without the spaces at its end that no `\` escapes. */
function trimTrailingSpaces(text: string): string {
    let end = 0;
    for (let index = 0; index < text.length; index += 1) {
        if (text[index] === "\\") {
            index += 1;
            end = index + 1;
        } else if (text[index] !== " ") {
            end = index + 1;
        }
    }

    return text.slice(0, end);
}

/** Whether the rules ignore the entry that `names` lead to from the top. */
function isIgnored(names: string[], isFolder: boolean, rules: string): boolean {
    return isGitIgnored({
        path: `${names.join("/")}${isFolder ? "/" : ""}`,
        rules,
        ignoreCase:
            process.platform === "win32" || process.platform === "darwin",
    });
}

/** Whether a symbolic link leads to a file. A broken one does not. */
async function leadsToFile(link: string): Promise<boolean> {
    try {
        return (await stat(link)).isFile();
    } catch (error) {
        if (hasCode(error, "ENOENT", "ENOTDIR", "ELOOP")) return false;
        throw error;
    }
}
