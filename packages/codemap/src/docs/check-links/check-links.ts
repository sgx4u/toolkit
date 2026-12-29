import { readdir } from "node:fs/promises";
import path from "node:path";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { maskCode } from "../../utils/mask-code.util.js";
import { readPage } from "../../utils/read-page.util.js";
import { extractLinks, resolveLink } from "../extract-links/extract-links.js";
import type { DocsFindingType } from "../find-doc-files/find-doc-files.type.js";
import { listAnchors } from "../list-anchors/list-anchors.js";

/**
 * Checks every local link of every Markdown page in the docs folder: the file
 * or folder must exist, and a Markdown page must have the `#anchor`.
 */
export async function checkLinks(options: {
    docsDirectory: string;
    /** The docs folder, relative to the repository root. */
    docsPath: string;
    pathExists: (relativePath: string) => Promise<boolean>;
}): Promise<DocsFindingType[]> {
    const { docsDirectory, docsPath, pathExists } = options;
    const texts = new Map<string, Promise<string>>();
    const read = (docPath: string): Promise<string> => {
        const known = texts.get(docPath);
        if (known !== undefined) {
            return known;
        }

        const text = readPage(path.join(docsDirectory, ...docPath.split("/")));
        texts.set(docPath, text);

        return text;
    };

    const anchorsByPath = new Map<string, Set<string>>();
    const findings: DocsFindingType[] = [];

    for (const page of await listPages(docsDirectory, "")) {
        for (const { target, line } of extractLinks(
            maskCode(await read(page)),
        )) {
            const { path: file, anchor } = resolveLink({
                target,
                docPath: page,
                docsPath,
            });
            if (!(await pathExists(file))) {
                findings.push({
                    path: page,
                    line,
                    message: `the link ${target} points to a file that does not exist`,
                });
                continue;
            }

            if (
                anchor === undefined ||
                anchor === "" ||
                !file.endsWith(".md")
            ) {
                continue;
            }

            const anchors =
                anchorsByPath.get(file) ?? listAnchors(await read(file));
            anchorsByPath.set(file, anchors);
            if (!anchors.has(anchor)) {
                findings.push({
                    path: page,
                    line,
                    message: `the link ${target} points to an anchor that ${file === page ? "this page" : "the page"} does not have`,
                });
            }
        }
    }

    return findings;
}

/** The Markdown files of a folder and its folders, relative to the docs folder, sorted. */
async function listPages(
    docsDirectory: string,
    folder: string,
): Promise<string[]> {
    const entries = await readdir(
        path.join(docsDirectory, ...folder.split("/")),
        { withFileTypes: true },
    );
    const pages: string[] = [];
    for (const entry of entries.sort((left, right) =>
        compareCodeUnits(left.name, right.name),
    )) {
        const entryPath =
            folder === "" ? entry.name : `${folder}/${entry.name}`;
        if (entry.isDirectory() && !entry.name.startsWith("_")) {
            pages.push(...(await listPages(docsDirectory, entryPath)));
        } else if (entry.isFile() && entry.name.endsWith(".md")) {
            pages.push(entryPath);
        }
    }

    return pages;
}
