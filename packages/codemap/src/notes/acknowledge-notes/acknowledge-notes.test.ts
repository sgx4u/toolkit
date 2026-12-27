import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createCliProject } from "../../../test/cli-project.js";
import { loadConfig } from "../../config/load-config/load-config.js";
import { acknowledgeNotes } from "./acknowledge-notes.js";

describe("acknowledgeNotes", () => {
    it("takes a default export and its member by the declared name", async () => {
        const project = await createCliProject({
            "src/a.ts":
                "export default class Button {\n    render(): void {}\n}\n",
            "docs/graph/notes/src/a.ts.yml":
                'schema: 1\nnodes:\n    "src/a.ts#default":\n        summary: A.\n    "src/a.ts#default.render":\n        summary: B.\n',
        });
        const configDirectory = path.join(project, "docs", "graph");
        const config = await loadConfig({
            configPath: path.join(configDirectory, "codemap.config.json"),
        });

        expect(
            await acknowledgeNotes({
                config,
                configDirectory,
                selection: {
                    kind: "ids",
                    ids: ["src/a.ts#Button", "src/a.ts#Button.render"],
                },
                cwd: configDirectory,
            }),
        ).toMatchObject({
            unedited: ["src/a.ts#default", "src/a.ts#default.render"],
        });
    });

    it("writes no notes file when one of them cannot be stamped", async () => {
        const first =
            'schema: 1\nnodes:\n    "src/a.ts#a":\n        summary: A.\n';
        const project = await createCliProject({
            "src/a.ts": "export const a = 1;\n",
            "src/b.ts": "export const b = 2;\n",
            "docs/graph/notes/src/a.ts.yml": first,
            "docs/graph/notes/src/b.ts.yml":
                'schema: 1\nnodes:\n    "src/b.ts#b":\n        summary: B.\n        reviewed: { body: aaa, mine: keep }\n',
        });
        const configDirectory = path.join(project, "docs", "graph");
        const config = await loadConfig({
            configPath: path.join(configDirectory, "codemap.config.json"),
        });

        await expect(
            acknowledgeNotes({
                config,
                configDirectory,
                selection: { kind: "ids", ids: ["src/a.ts#a", "src/b.ts#b"] },
                cwd: configDirectory,
            }),
        ).rejects.toThrow("cannot be stamped");
        expect(
            await readFile(
                path.join(configDirectory, "notes", "src", "a.ts.yml"),
                "utf8",
            ),
        ).toBe(first);
    });

    it("stamps the file hash on a file note, refuses an empty one and rejects an id without a note", async () => {
        const project = await createCliProject({
            "src/a.ts": "export const a = 1;\nexport const b = 2;\n",
            "docs/graph/notes/src/a.ts.yml":
                'schema: 1\nfile:\n    summary: A.\nnodes:\n    "src/a.ts#a":\n        summary:\n',
        });
        const configDirectory = path.join(project, "docs", "graph");
        const config = await loadConfig({
            configPath: path.join(configDirectory, "codemap.config.json"),
        });
        const acknowledge = async (
            ids: readonly string[],
        ): ReturnType<typeof acknowledgeNotes> =>
            await acknowledgeNotes({
                config,
                configDirectory,
                selection: { kind: "ids", ids },
                cwd: configDirectory,
            });

        expect(await acknowledge(["./src\\a.ts"])).toMatchObject({
            unedited: ["src/a.ts"],
        });
        expect(await acknowledge(["src/a.ts", "src/a.ts#b"])).toEqual({
            kind: "unknown",
            ids: ["src/a.ts#b"],
        });
        expect(await acknowledge(["src/a.ts#a", "src/a.ts"])).toEqual({
            kind: "acknowledged",
            edited: [],
            unedited: ["src/a.ts"],
            empty: ["src/a.ts#a"],
            skipped: [],
        });
        expect(
            await readFile(
                path.join(configDirectory, "notes", "src", "a.ts.yml"),
                "utf8",
            ),
        ).toMatch(
            /^schema: 1\nfile:\n {4}summary: A\.\n {4}reviewed:\n {8}file: "?[0-9a-f]{12}"?\n {8}text: "?[0-9a-f]{12}"?\nnodes:\n {4}"src\/a\.ts#a":\n {8}summary:\n$/u,
        );
    });
});
