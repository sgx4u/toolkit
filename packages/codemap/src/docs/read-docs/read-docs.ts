import path from "node:path";
import { maskCode } from "../../utils/mask-code.util.js";
import { readPage } from "../../utils/read-page.util.js";
import { findDocFiles } from "../find-doc-files/find-doc-files.js";
import { findDocsPath } from "../find-docs-path/find-docs-path.js";
import type { DocsFindingType } from "../find-doc-files/find-doc-files.type.js";
import { readFrontmatter } from "../read-frontmatter/read-frontmatter.js";
import type { DocType } from "./read-docs.type.js";

/** Reads every file `findDocFiles` finds, with its frontmatter. */
export async function readDocs(
    docsDirectory: string,
): Promise<{ docs: DocType[]; docsPath: string; findings: DocsFindingType[] }> {
    const { files, findings } = await findDocFiles(docsDirectory);
    const docsPath = await findDocsPath(docsDirectory);
    const docs = await Promise.all(
        files.map(async (file): Promise<DocType> => {
            const text = await readPage(
                path.join(docsDirectory, ...file.path.split("/")),
            );

            return {
                ...file,
                text,
                docsPath,
                maskedText: maskCode(text),
                frontmatter: readFrontmatter(text),
            };
        }),
    );

    return { docs, docsPath, findings };
}
