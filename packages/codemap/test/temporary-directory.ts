import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach } from "vitest";

const created: string[] = [];

afterEach(async () => {
    await Promise.all(
        created
            .splice(0)
            .map((directory) =>
                rm(directory, { recursive: true, force: true }),
            ),
    );
});

/**
 * Creates an empty folder in the operating system's temporary folder, removed
 * after the current test.
 *
 * @returns The folder's absolute path.
 */
export async function createTemporaryDirectory(): Promise<string> {
    const directory = await mkdtemp(path.join(tmpdir(), "codemap-test-"));
    created.push(directory);
    return directory;
}
