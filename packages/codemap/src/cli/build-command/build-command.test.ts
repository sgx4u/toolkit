import { cp, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
    createCliProject,
    readTree,
    runCommand,
    runGit,
    writeFiles,
} from "../../../test/cli-project.js";
import { createDocsProject } from "../../../test/docs-project.js";
import { expectNoSourceCode } from "../../../test/source-code.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import type { PositionedGraphType } from "../../graph/layout-graph/layout-graph.type.js";
import { readViewerScript } from "../../viewer-html/read-viewer-script/read-viewer-script.js";
import { renderViewerHtml } from "../../viewer-html/render-viewer-html/render-viewer-html.js";

const shelf = fileURLToPath(
    new URL("../../../test/fixtures/shelf/", import.meta.url),
);
const priceSource =
    "export function withTax(price: number): number {\n    return price * 1.2;\n}\n";

function graphFile(project: string): string {
    return path.join(project, "docs", "graph", "view", "graph.json");
}

function pageFile(project: string): string {
    return path.join(path.dirname(graphFile(project)), "index.html");
}

function readDocs(project: string): Promise<Record<string, string>> {
    return readTree(path.join(project, "docs"));
}

/** Gives the empty summaries of a project a sentence, as an agent would. */
async function fillNotes(project: string, sentence: string): Promise<void> {
    const notes = path.join(project, "docs", "graph", "notes");
    for (const [file, text] of Object.entries(await readTree(notes))) {
        await writeFiles(notes, {
            [file]: text.replaceAll(/summary:.*$/gmu, `summary: ${sentence}`),
        });
    }
}

function isJson(text: string): boolean {
    return text.startsWith("{");
}

describe("codemap build", () => {
    it("writes the view only, with the same bytes every time, and leaves a current one alone", async () => {
        const project = await createCliProject({ "src/price.ts": priceSource });
        await runCommand(project, ["update"]);
        const before = await readDocs(project);

        expect(await runCommand(project, ["build"])).toEqual({
            exitCode: 0,
            stdout: "codemap build: graph.json written, index.html written, 4 layers.\n",
            stderr: "",
        });

        const text = await readFile(graphFile(project), "utf8");
        const html = await readFile(pageFile(project), "utf8");
        expect(await readDocs(project)).toEqual({
            ...before,
            "graph/view/graph.json": text,
            "graph/view/index.html": html,
        });
        expect(Object.keys(JSON.parse(text) as object)).toEqual([
            "generatedBy",
            "inputsHash",
            "layers",
            "project",
            "schema",
        ]);
        expect(text).toMatch(/^\{\n\t"generatedBy": .*\n\}\n$/su);
        expect(text).not.toContain(path.basename(project));

        const { mtimeMs } = await stat(graphFile(project));
        expect((await runCommand(project, ["build"])).stdout).toContain(
            "graph.json kept, index.html kept",
        );
        expect((await stat(graphFile(project))).mtimeMs).toBe(mtimeMs);

        await rm(path.dirname(graphFile(project)), { recursive: true });
        await runCommand(project, ["build"]);
        expect(await readFile(graphFile(project), "utf8")).toBe(text);
        expect(await readFile(pageFile(project), "utf8")).toBe(html);
    });

    it("writes nothing when only the positions differ from the committed view", async () => {
        const project = await createCliProject({ "src/price.ts": priceSource });
        await runCommand(project, ["build"]);

        // The positions another machine would have rounded differently.
        const moved = (await readFile(graphFile(project), "utf8")).replace(
            /"x": -?\d+/u,
            '"x": 123456',
        );
        await writeFile(graphFile(project), moved);
        // The page that machine committed with it.
        const html = renderViewerHtml({
            graph: JSON.parse(moved) as PositionedGraphType,
            script: await readViewerScript(),
        });
        await writeFile(pageFile(project), html);

        const result = await runCommand(project, ["build"]);
        expect(result).toEqual({
            exitCode: 0,
            stdout: "codemap build: the view is up to date, graph.json kept, index.html kept, 4 layers.\n",
            stderr: "",
        });
        expect(await readFile(graphFile(project), "utf8")).toBe(moved);
        expect(await readFile(pageFile(project), "utf8")).toBe(html);

        await writeFile(graphFile(project), moved.replace("withTax", "other"));
        expect((await runCommand(project, ["build"])).stdout).toContain(
            "graph.json written",
        );
        expect(await readFile(graphFile(project), "utf8")).not.toContain(
            "other",
        );
    });

    it("needs no facts files or notes, and shows a note as missing", async () => {
        const project = await createCliProject({ "src/price.ts": priceSource });
        expect((await runCommand(project, ["build"])).exitCode).toBe(0);
        expect(Object.keys(await readDocs(project))).toEqual([
            "graph/codemap.config.json",
            "graph/view/graph.json",
            "graph/view/index.html",
        ]);
        expect(await readFile(graphFile(project), "utf8")).toContain(
            '"attention": "missing"',
        );
    });

    it("builds the Shelf fixture under 500 KB, with no source code in it", async () => {
        const project = await createTemporaryDirectory();
        await cp(shelf, project, { recursive: true });
        expect((await runCommand(project, ["build"])).exitCode).toBe(0);

        const [viewFile = ""] = Object.keys(await readTree(project)).filter(
            (file) => file.endsWith("/graph.json"),
        );
        const text = await readFile(path.join(project, viewFile), "utf8");
        expect(Buffer.byteLength(text)).toBeLessThan(500_000);

        const graph = JSON.parse(text) as PositionedGraphType;
        expect(Object.keys(graph.layers).length).toBeGreaterThan(10);

        const sources = Object.keys(await readTree(project)).filter(
            (file) => /\.tsx?$/u.test(file) && !file.endsWith(".d.ts"),
        );
        expectNoSourceCode(graph, project, sources);
        const page = await readFile(
            path.join(project, path.dirname(viewFile), "index.html"),
            "utf8",
        );

        expect(Buffer.byteLength(page)).toBeLessThan(1_000_000);
    });

    it("exits 2 for an unknown argument or a bad config, writing nothing", async () => {
        const project = await createCliProject(
            { "src/price.ts": priceSource },
            { tsconfig: 4 },
        );
        const argument = await runCommand(project, ["build", "--fix"]);

        expect(argument.exitCode).toBe(2);
        expect(argument.stderr).toBe(
            'codemap build: unexpected argument "--fix". It takes --check.\n',
        );

        const config = await runCommand(project, ["build"]);
        expect(config.exitCode).toBe(2);
        expect(config.stderr).toContain("tsconfig");
        expect(Object.keys(await readDocs(project))).toEqual([
            "graph/codemap.config.json",
        ]);
    });
});

describe("codemap build --check", () => {
    it("passes on a current view, and fails after an edited note, writing nothing", async () => {
        const project = await createCliProject({ "src/price.ts": priceSource });
        await runCommand(project, ["update"]);
        const missing = await runCommand(project, ["build", "--check"]);
        expect(missing.exitCode).toBe(1);
        expect(Object.keys(await readDocs(project))).not.toContain(
            "graph/view/graph.json",
        );

        await runCommand(project, ["build"]);
        expect(await runCommand(project, ["build", "--check"])).toEqual({
            exitCode: 0,
            stdout: "codemap build --check: the view is up to date.\n",
            stderr: "",
        });

        await fillNotes(project, "Adds the tax.");
        await runCommand(project, ["update"]);
        const before = await readDocs(project);
        expect(await runCommand(project, ["build", "--check"])).toEqual({
            exitCode: 1,
            stdout: "codemap build --check: graph.json is missing or out of date. Run codemap build.\n",
            stderr: "",
        });
        expect(await readDocs(project)).toEqual(before);
    });

    it("compares the page with the one of the committed graph.json", async () => {
        const project = await createCliProject({ "src/price.ts": priceSource });
        await runCommand(project, ["build"]);
        const page = await readFile(pageFile(project), "utf8");
        await writeFile(pageFile(project), page.replace("withTax", "x"));
        const result = await runCommand(project, ["build", "--check"]);

        expect(result.exitCode).toBe(1);
        expect(result.stdout).toContain("index.html is missing or out of date");
    });

    it("accepts positions another machine rounded differently, but no other edit", async () => {
        const project = await createCliProject({ "src/price.ts": priceSource });
        await runCommand(project, ["build"]);
        const text = await readFile(graphFile(project), "utf8");
        const check = async (edited: string): Promise<number> => {
            expect(edited).not.toBe(text);

            await writeFile(graphFile(project), edited);
            // The page another machine would have committed with that file.
            if (isJson(edited)) {
                await writeFile(
                    pageFile(project),
                    renderViewerHtml({
                        graph: JSON.parse(edited) as PositionedGraphType,
                        script: await readViewerScript(),
                    }),
                );
            }
            return (await runCommand(project, ["build", "--check"])).exitCode;
        };

        expect(await check(text.replace(/"x": -?\d+/u, '"x": 123456'))).toBe(0);
        expect(await check(text.replace(/,\n\t*"x": -?\d+/u, ""))).toBe(1);
        expect(await check(text.replace("withTax", "withoutTax"))).toBe(1);
        expect(await check(text.trimEnd())).toBe(1);
        expect(await check("not JSON")).toBe(1);
    });
});

describe("the local chain", () => {
    it("still refreshes the view when a note is missing, and check lists that note", async () => {
        const project = await createDocsProject();
        const source = await createCliProject({
            "src/bookmarks/price.ts": priceSource,
        });
        await cp(source, project, { recursive: true });
        runGit(project, ["init", "-q"]);
        await runCommand(project, ["update"]);
        await fillNotes(project, "Filled in.");
        const chain = async (): Promise<string[]> => {
            const failures: string[] = [];
            for (const command of [
                ["update"],
                ["ack", "--all-edited"],
                ["build"],
                ["check"],
                ["docs-check"],
            ]) {
                const result = await runCommand(project, command);
                if (result.exitCode !== 0) {
                    failures.push(result.stdout);
                    break;
                }
            }
            return failures;
        };

        expect(await chain()).toEqual([]);

        const before = await readFile(graphFile(project), "utf8");
        await writeFiles(project, {
            "src/bookmarks/price.ts": `${priceSource}\nexport const rate = 1.2;\n`,
        });
        expect(await chain()).toEqual([
            "codemap check: 1 error, 1 warning.\n    error    missing  src/bookmarks/price.ts#rate (empty summary)\n    warning  stale    src/bookmarks/price.ts (file changed)\n",
        ]);
        expect(await readFile(graphFile(project), "utf8")).not.toBe(before);
        expect((await runCommand(project, ["build", "--check"])).exitCode).toBe(
            0,
        );
    });
});

describe("codemap --config", () => {
    it("is repeated in each command that build --check and check suggest", async () => {
        const project = await createCliProject({ "src/price.ts": priceSource });
        const config = ["--config", "docs/graph/codemap.config.json"];
        await runCommand(project, [...config, "update"]);

        const build = await runCommand(project, [
            ...config,
            "build",
            "--check",
        ]);
        const check = await runCommand(project, [...config, "check"]);

        expect(build.stdout).toContain(
            "Run codemap build --config docs/graph/codemap.config.json.\n",
        );
        expect(check.stdout).toContain(
            "run codemap build --config docs/graph/codemap.config.json",
        );
    });
});
