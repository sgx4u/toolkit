import { readFile } from "node:fs/promises";
import path from "node:path";
import { removeBom } from "../../utils/remove-bom.util.js";

/**
 * Reads the web address of the repository from the `repository` field of the
 * `package.json` beside the docs folder.
 */
export async function readRepositoryUrl(
    docsDirectory: string,
): Promise<string | undefined> {
    const packagePath = path.join(docsDirectory, "..", "package.json");
    let repository: unknown;
    try {
        const content = JSON.parse(
            removeBom(await readFile(packagePath, "utf8")),
        ) as {
            repository?: unknown;
        } | null;
        repository = content?.repository;
    } catch {
        // A docs folder may stand alone.
        return undefined;
    }

    const url =
        typeof repository === "object" && repository !== null
            ? (repository as { url?: unknown }).url
            : repository;

    return typeof url === "string" ? toWebAddress(url) : undefined;
}

/** The `https` address for any form a `repository` field may have. */
function toWebAddress(url: string): string | undefined {
    const short = /^(?:github:)?([\w.-]+\/[\w.-]+)$/u.exec(url)?.[1];
    const address = short === undefined ? url : `https://github.com/${short}`;
    const [, host, name] =
        /^(?:git\+)?(?:(?:https?|ssh|git):\/\/(?:[^@/]+@)?|git@)([^/:]+)[/:](.+?)(?:\.git)?\/?$/u.exec(
            address,
        ) ?? [];

    return host === undefined ? undefined : `https://${host}/${name}`;
}
