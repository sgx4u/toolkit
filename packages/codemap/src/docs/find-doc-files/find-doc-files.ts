import { readdir } from "node:fs/promises";
import path from "node:path";
import {
    BRAIN_README_PATH,
    MODULES_PATH,
    PRODUCT_PATH,
} from "../../constants/docs.constants.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { isFile } from "../../utils/file-system.util.js";
import type { DocFileType, DocsFindingType } from "./find-doc-files.type.js";

const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/**
 * Finds the files of the module layout under `brain/`: `README.md`,
 * `product.md`, and under `brain/modules/` every module's `README.md` and
 * `T-<nnn>-<slug>.md` task files, sub-modules included.
 */
export async function findDocFiles(docsDirectory: string): Promise<{
    files: DocFileType[];
    findings: DocsFindingType[];
}> {
    const files: DocFileType[] = [];
    const findings: DocsFindingType[] = [];

    for (const [kind, pagePath] of [
        ["brain", BRAIN_README_PATH],
        ["product", PRODUCT_PATH],
    ] as const) {
        if (await isFile(path.join(docsDirectory, pagePath))) {
            files.push({ kind, path: pagePath, modulePath: "" });
        } else {
            findings.push({ path: pagePath, message: "the file is missing" });
        }
    }

    for (const name of await listFolders(
        path.join(docsDirectory, MODULES_PATH),
    )) {
        await visitModule({ docsDirectory, modulePath: name, files, findings });
    }

    files.sort((left, right) => compareCodeUnits(left.path, right.path));

    return { files, findings };
}

/** Adds the files and findings of one module folder and its sub-modules. */
async function visitModule(options: {
    docsDirectory: string;
    modulePath: string;
    files: DocFileType[];
    findings: DocsFindingType[];
}): Promise<void> {
    const { docsDirectory, modulePath, files, findings } = options;
    const folderPath = `${MODULES_PATH}/${modulePath}`;
    const directory = path.join(docsDirectory, ...folderPath.split("/"));
    const folderName = modulePath.split("/").at(-1) ?? "";

    if (!KEBAB_CASE.test(folderName)) {
        findings.push({
            path: folderPath,
            message: `the module folder "${folderName}" is not lowercase kebab-case`,
        });
    }

    const entries = await readdir(directory, { withFileTypes: true });
    const names = entries
        .filter((entry) => entry.isFile() && /\.md$/iu.test(entry.name))
        .map((entry) => entry.name);
    if (!names.includes("README.md")) {
        findings.push({
            path: folderPath,
            message: "the module folder has no README.md",
        });
    }

    for (const name of names) {
        const filePath = `${folderPath}/${name}`;
        if (name === "README.md") {
            files.push({ kind: "module", path: filePath, modulePath });
            continue;
        }

        const taskNumber = readTaskNumber(name);
        if (taskNumber === undefined) {
            findings.push({
                path: filePath,
                message:
                    "the file name is not T-<nnn>-<slug>.md, with three digits and a lowercase kebab-case slug",
            });
            continue;
        }

        files.push({ kind: "task", path: filePath, modulePath, taskNumber });
    }

    for (const name of await listFolders(directory)) {
        await visitModule({
            docsDirectory,
            modulePath: `${modulePath}/${name}`,
            files,
            findings,
        });
    }
}

/** The three digits of a task's file name, or `undefined` when it is not one. */
function readTaskNumber(fileName: string): string | undefined {
    const [, taskNumber, slug = ""] =
        /^T-(\d{3})-(.+)\.md$/u.exec(fileName) ?? [];

    return KEBAB_CASE.test(slug) ? taskNumber : undefined;
}

/**
 * The names of a folder's folders that do not start with `_`, sorted; none when
 * it does not exist.
 */
async function listFolders(directory: string): Promise<string[]> {
    try {
        const entries = await readdir(directory, { withFileTypes: true });
        return entries
            .filter(
                (entry) => entry.isDirectory() && !entry.name.startsWith("_"),
            )
            .map((entry) => entry.name)
            .sort(compareCodeUnits);
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            return [];
        }

        throw error;
    }
}
