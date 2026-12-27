import path from "node:path";
import { describe, expect, it } from "vitest";
import { writeFiles } from "../../../test/cli-project.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { readRepositoryUrl } from "./read-repository-url.js";

async function read(packageJson: string): Promise<string | undefined> {
    const project = await createTemporaryDirectory();
    await writeFiles(project, { "package.json": packageJson });
    return readRepositoryUrl(path.join(project, "docs"));
}

describe("readRepositoryUrl", () => {
    it.each([
        "https://github.com/example/shelf",
        "git+https://github.com/example/shelf.git",
        "git@github.com:example/shelf.git",
        "ssh://git@github.com/example/shelf.git",
        "example/shelf",
        "github:example/shelf",
        { type: "git", url: "https://github.com/example/shelf.git" },
    ])("reads %j", async (repository) => {
        expect(await read(JSON.stringify({ repository }))).toBe(
            "https://github.com/example/shelf",
        );
    });

    it.each(["{}", "null", "{", '{"repository":{}}', '{"repository":"x"}'])(
        "gives nothing for %s",
        async (packageJson) => {
            expect(await read(packageJson)).toBeUndefined();
        },
    );

    it("gives nothing without a package.json", async () => {
        const project = await createTemporaryDirectory();
        expect(
            await readRepositoryUrl(path.join(project, "docs")),
        ).toBeUndefined();
    });
});
