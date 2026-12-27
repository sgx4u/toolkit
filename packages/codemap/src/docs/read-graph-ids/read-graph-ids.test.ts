import path from "node:path";
import { describe, expect, it } from "vitest";
import {
    createCliProject,
    runCommand,
    writeFiles,
} from "../../../test/cli-project.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { readGraphIds } from "./read-graph-ids.js";

describe("readGraphIds", () => {
    it("reads the ids of the project, packages, folders, files, declarations and notes", async () => {
        const project = await createCliProject({
            "src/shelf/shelf.ts": "export function open(): void {}\n",
        });
        await runCommand(project, ["update"]);
        await writeFiles(project, {
            "docs/graph/notes/_folders/src/planned.yml":
                "schema: 1\nsummary: Will hold the plans.\n",
        });
        const { ids, packagePaths } = await readGraphIds(
            path.join(project, "docs/graph/codemap.config.json"),
        );

        expect(packagePaths).toEqual(["."]);
        expect([...ids]).toEqual(
            expect.arrayContaining([
                "project:root",
                "dir:src",
                "dir:src/shelf",
                "dir:src/planned",
                "src/shelf/shelf.ts",
                "src/shelf/shelf.ts#open",
            ]),
        );
        expect([...ids].some((id) => id.startsWith("pkg:"))).toBe(true);
    });

    it("gives no ids without facts", async () => {
        const project = await createTemporaryDirectory();
        expect(
            await readGraphIds(path.join(project, "graph", "x.json")),
        ).toEqual({
            ids: new Set(),
            packagePaths: undefined,
        });
    });

    it("adds the route of a route handler", async () => {
        const project = await createTemporaryDirectory();
        await writeFiles(project, {
            "facts/a.ts.json": JSON.stringify({
                generatedBy: "@sgx4u/codemap",
                file: "a.ts",
                nodes: [
                    { id: "a.ts#A.get", http: { method: "GET", path: "/a" } },
                ],
            }),
        });
        const { ids } = await readGraphIds(path.join(project, "x.json"));

        expect([...ids]).toEqual([
            "project:root",
            "a.ts",
            "a.ts#A.get",
            "route:GET /a",
        ]);
    });
});
