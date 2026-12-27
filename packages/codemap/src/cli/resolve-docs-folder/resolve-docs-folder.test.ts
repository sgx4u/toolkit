import path from "node:path";
import { describe, expect, it } from "vitest";
import { createDocsProject } from "../../../test/docs-project.js";
import {
    formatDocPath,
    formatDocsFinding,
    resolveDocsFolder,
} from "./resolve-docs-folder.js";
import type { DocsFolderType } from "./resolve-docs-folder.type.js";

async function resolve(
    cwd: string,
    argv: string[],
): Promise<{ folder: DocsFolderType | undefined; error: string }> {
    let error = "";
    const output = { write: (text: string) => (error += text) };
    const folder = await resolveDocsFolder("x", {
        argv,
        cwd,
        stdout: output,
        stderr: output,
        env: {},
        configPath: "",
        isConfigPathGiven: false,
    });
    return { folder, error };
}

describe("resolveDocsFolder", () => {
    it("takes docs, or the folder --docs names", async () => {
        const project = await createDocsProject();
        const directory = path.join(project, "docs");
        expect((await resolve(project, [])).folder).toEqual({
            directory,
            shownPath: "docs",
            isNamed: false,
        });

        const { folder } = await resolve(directory, ["--docs", "."]);
        expect(folder).toEqual({ directory, shownPath: "", isNamed: true });
        expect(formatDocPath(folder as DocsFolderType, "a.md")).toBe("a.md");
    });

    it("says what is wrong", async () => {
        const project = await createDocsProject();
        expect(await resolve(project, ["--docs", "src"])).toEqual({
            folder: undefined,
            error: "codemap x: src has no brain/ folder, so it holds no docs. Name the docs folder with --docs <folder>.\n",
        });
        expect((await resolve(project, ["--doc"])).error).toContain(
            'unexpected arguments "--doc"',
        );
    });
});

describe("formatDocsFinding", () => {
    it("adds the line when there is one", () => {
        const folder = { directory: "", shownPath: "docs", isNamed: false };
        const finding = { path: "a.md", message: "no" };
        expect(formatDocsFinding(folder, finding)).toBe("    docs/a.md: no\n");
        expect(formatDocsFinding(folder, { ...finding, line: 3 })).toBe(
            "    docs/a.md:3: no\n",
        );
    });
});
