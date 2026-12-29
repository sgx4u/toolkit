import { readdir } from "node:fs/promises";
import path from "node:path";
import { PROJECT_PATH } from "../../constants/docs.constants.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { findSection } from "../../utils/find-section.util.js";
import { maskCode } from "../../utils/mask-code.util.js";
import { readPage } from "../../utils/read-page.util.js";
import { listLinkedFiles } from "../extract-links/extract-links.js";
import type { DocsFindingType } from "../find-doc-files/find-doc-files.type.js";

/** Checks the manual in `project/`, when there is one. */
export async function checkChapters(options: {
    docsDirectory: string;
    /** The docs folder, relative to the repository root. */
    docsPath: string;
}): Promise<DocsFindingType[]> {
    const { docsDirectory, docsPath } = options;
    const manual = await readManualFolder(docsDirectory, PROJECT_PATH);
    if (manual === undefined) {
        return [];
    }

    const findings = checkFolder(manual, docsPath);
    const linked = listLinkedFiles({
        maskedText: manual.readme ?? "",
        docPath: readmeOf(PROJECT_PATH),
        docsPath,
    });

    for (const name of manual.folders) {
        const folder = await readManualFolder(
            docsDirectory,
            `${PROJECT_PATH}/${name}`,
        );
        if (folder === undefined || !folder.hasMarkdown) {
            continue;
        }

        findings.push(...checkFolder(folder, docsPath));
        if (!linked.includes(readmeOf(folder.path))) {
            findings.push({
                path: readmeOf(PROJECT_PATH),
                message: `the manual ${folder.path}/ is not linked; link its README.md`,
            });
        }
    }

    return findings;
}

type ManualFolderType = {
    /** Relative to the docs folder, with `/`. */
    path: string;

    /** The README with its code blanked, when there is one. */
    readme: string | undefined;

    /** The other Markdown files, sorted. */
    chapters: string[];

    /** The folders in it that do not start with `_`, sorted. */
    folders: string[];
    hasMarkdown: boolean;
};

/**
 * Reads what one manual folder holds; `undefined` when there is no such folder.
 */
async function readManualFolder(
    docsDirectory: string,
    folderPath: string,
): Promise<ManualFolderType | undefined> {
    const directory = path.join(docsDirectory, ...folderPath.split("/"));
    let entries;
    try {
        entries = await readdir(directory, { withFileTypes: true });
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            return undefined;
        }

        throw error;
    }

    const names = entries
        .filter((entry) => entry.isFile() && /\.md$/iu.test(entry.name))
        .map((entry) => entry.name);

    return {
        path: folderPath,
        readme: names.includes("README.md")
            ? maskCode(await readPage(path.join(directory, "README.md")))
            : undefined,
        chapters: names
            .filter((name) => name !== "README.md")
            .sort(compareCodeUnits),
        folders: entries
            .filter(
                (entry) => entry.isDirectory() && !entry.name.startsWith("_"),
            )
            .map((entry) => entry.name)
            .sort(compareCodeUnits),
        hasMarkdown: names.length > 0,
    };
}

/** Checks the names, numbers and reading order of one folder's chapters. */
function checkFolder(
    folder: ManualFolderType,
    docsPath: string,
): DocsFindingType[] {
    const { path: folderPath, readme, chapters } = folder;
    const findings: DocsFindingType[] = [];
    const named = chapters.filter((name) => /^\d{2}-.+\.md$/u.test(name));

    for (const name of chapters) {
        if (!named.includes(name)) {
            findings.push({
                path: `${folderPath}/${name}`,
                message: "the chapter's file name is not <nn>-<title>.md",
            });
        }
    }

    for (const [index, name] of named.entries()) {
        const expected = String(index + 1).padStart(2, "0");
        if (!name.startsWith(`${expected}-`)) {
            findings.push({
                path: `${folderPath}/${name}`,
                message: `the chapter must be number ${expected}; chapters are numbered from 01, without gaps or repeats`,
            });
            // Every later number is off by the same step.
            break;
        }
    }

    const readmePath = readmeOf(folderPath);
    if (readme === undefined) {
        findings.push({ path: readmePath, message: "the file is missing" });
        return findings;
    }

    const section = findSection(readme, "reading-order");
    const listed = listLinkedFiles({
        maskedText:
            section === undefined
                ? ""
                : readme.slice(section.start, section.end),
        docPath: readmePath,
        docsPath,
    }).filter((target) => named.includes(target.slice(folderPath.length + 1)));
    const missing = named.filter(
        (name) => !listed.includes(`${folderPath}/${name}`),
    );
    findings.push(
        ...missing.map((name) => ({
            path: readmePath,
            message: `the reading order does not link the chapter ${name}`,
        })),
    );

    if (
        missing.length === 0 &&
        listed.some((target, index) => !target.endsWith(`/${named[index]}`))
    ) {
        findings.push({
            path: readmePath,
            message: "the reading order links the chapters out of order",
        });
    }

    return findings;
}

/** The path of a folder's README. */
function readmeOf(folderPath: string): string {
    return `${folderPath}/README.md`;
}
