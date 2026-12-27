import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { CommandResultType } from "../../../test/cli-project.js";
import {
    createCliProject,
    readTree,
    runCommand,
    runGit,
    writeFiles,
} from "../../../test/cli-project.js";

const priceSource =
    "export function withTax(price: number): number {\n    return price * 1.2;\n}\n\nexport function withoutTax(price: number): number {\n    return price / 1.2;\n}\n";
const withTax = "src/price.ts#withTax";
const withoutTax = "src/price.ts#withoutTax";

function notesPath(project: string, file = "src/price.ts.yml"): string {
    return path.join(project, "docs", "graph", "notes", ...file.split("/"));
}

async function editNotes(
    project: string,
    edit: (text: string) => string,
): Promise<void> {
    const filePath = notesPath(project);
    await writeFile(filePath, edit(await readFile(filePath, "utf8")));
}

/** A committed project whose notes are all written, stamped and current. */
async function createAcknowledgedProject(): Promise<string> {
    const project = await createCliProject({ "src/price.ts": priceSource });
    runGit(project, ["init", "-q"]);
    await runCommand(project, ["update"]);
    const notes = path.join(project, "docs", "graph", "notes");
    for (const [file, text] of Object.entries(await readTree(notes))) {
        await writeFiles(notes, {
            [file]: text.replaceAll(/^( *)summary:$/gmu, "$1summary: Filled."),
        });
    }

    expect(await runCommand(project, ["ack", "--all-edited"])).toEqual({
        exitCode: 0,
        stdout: [
            "codemap ack: 3 acknowledged, 0 not stamped.",
            "    src/price.ts (acknowledged)",
            `    ${withTax} (acknowledged)`,
            `    ${withoutTax} (acknowledged)`,
            "",
        ].join("\n"),
        stderr: "",
    });

    runGit(project, ["add", "-A"]);
    runGit(project, ["commit", "-q", "-m", "notes"]);
    return project;
}

/** Rebuilds the view, so only the findings about notes are left. */
async function buildAndCheck(
    project: string,
    argv: readonly string[],
): Promise<CommandResultType> {
    await runCommand(project, ["build"]);
    return runCommand(project, argv);
}

describe("codemap ack", () => {
    it("lets check pass after update, an edit and ack --all-edited", async () => {
        const project = await createAcknowledgedProject();
        expect(
            (await buildAndCheck(project, ["check", "--strict"])).stdout,
        ).toBe("codemap check: 0 errors, 0 warnings.\n");

        await writeFiles(project, {
            "src/price.ts": priceSource
                .replace("price: number", "net: number")
                .replace("price * 1.2", "net * 1.2"),
        });
        await runCommand(project, ["update"]);

        expect((await runCommand(project, ["check"])).exitCode).toBe(1);

        await editNotes(project, (text) =>
            text
                .replace("summary: Filled.", "summary: Prices.")
                .replace(
                    `"${withTax}":\n        summary: Filled.`,
                    `"${withTax}":\n        summary: Adds the tax.`,
                ),
        );
        await runCommand(project, ["ack", "--all-edited"]);

        expect(
            (await buildAndCheck(project, ["check", "--strict"])).stdout,
        ).toBe("codemap check: 0 errors, 0 warnings.\n");
    });

    it("stamps only the edited note and leaves a stale one nobody edited", async () => {
        const project = await createAcknowledgedProject();
        await writeFiles(project, {
            "src/price.ts": priceSource.replaceAll("1.2", "1.25"),
        });
        await runCommand(project, ["update"]);
        await editNotes(project, (text) =>
            text.replace(
                `"${withTax}":\n        summary: Filled.`,
                `"${withTax}":\n        summary: Adds the tax.`,
            ),
        );
        // Staged or not, an uncommitted edit counts.
        runGit(project, ["add", "-A"]);
        const before = await readFile(notesPath(project), "utf8");

        expect(
            (await runCommand(project, ["ack", "--all-edited"])).stdout,
        ).toBe(
            `codemap ack: 1 acknowledged, 0 not stamped.\n    ${withTax} (acknowledged)\n`,
        );

        const after = await readFile(notesPath(project), "utf8");
        const changed = after
            .split("\n")
            .filter((line, index) => line !== before.split("\n")[index]);
        expect(changed).toEqual([
            expect.stringMatching(/^ {12}body: "?[0-9a-f]{12}"?$/u),
            expect.stringMatching(/^ {12}text: "?[0-9a-f]{12}"?$/u),
        ]);
        expect((await buildAndCheck(project, ["check"])).stdout).toBe(
            [
                "codemap check: 0 errors, 2 warnings.",
                "    warning  stale    src/price.ts (file changed)",
                `    warning  stale    ${withoutTax} (body changed)`,
                "",
            ].join("\n"),
        );
    });

    it("skips a note whose code changed after its review while its words did not", async () => {
        const project = await createAcknowledgedProject();
        const written = `"${withTax}":\n        summary: Filled.`;
        await editNotes(project, (text) =>
            text.replace(
                written,
                `"${withTax}":\n        summary: Returns the price.`,
            ),
        );
        await runCommand(project, ["ack", "--all-edited"]);
        await writeFiles(project, {
            "src/price.ts": priceSource.replace("price * 1.2", "price * 2"),
        });
        await runCommand(project, ["update"]);
        const before = await readFile(notesPath(project), "utf8");

        expect(await runCommand(project, ["ack", "--all-edited"])).toEqual({
            exitCode: 0,
            stdout: `codemap ack: 0 acknowledged, 1 not stamped.\n    ${withTax} (code changed, note did not, not stamped)\n`,
            stderr: "",
        });
        expect(await readFile(notesPath(project), "utf8")).toBe(before);
        expect((await buildAndCheck(project, ["check"])).stdout).toContain(
            `${withTax} (body changed)`,
        );

        await editNotes(project, (text) =>
            text.replace("Returns the price.", "Doubles the price."),
        );
        expect(
            (await runCommand(project, ["ack", "--all-edited"])).stdout,
        ).toContain(`${withTax} (acknowledged)`);
        expect((await buildAndCheck(project, ["check"])).stdout).not.toContain(
            `${withTax} (body changed)`,
        );
    });

    it("stamps an edited note reviewed without a hash of its words", async () => {
        const project = await createAcknowledgedProject();
        await editNotes(project, (text) =>
            text
                .replaceAll(/\n +text: .*/gu, "")
                .replace("summary: Filled.", "summary: Prices."),
        );
        await writeFiles(project, {
            "src/price.ts": priceSource.replaceAll("1.2", "1.25"),
        });

        expect(
            (await runCommand(project, ["ack", "--all-edited"])).stdout,
        ).toBe(
            "codemap ack: 1 acknowledged, 0 not stamped.\n    src/price.ts (acknowledged)\n",
        );
    });

    it("does not count a new comment, key order or reviewed hash as an edit", async () => {
        const project = await createAcknowledgedProject();
        await editNotes(project, (text) =>
            text
                .replace("schema: 1", "# Mine.\nschema: 1")
                .replaceAll(
                    "inputs: {}\n        outputs:",
                    "outputs:\n        inputs: {}",
                )
                .replace(/file: "?[0-9a-f]{12}"?/u, "file: 000000000000"),
        );

        expect(
            (await runCommand(project, ["ack", "--all-edited"])).stdout,
        ).toBe("codemap ack: 0 acknowledged, 0 not stamped.\n");
    });

    it("stamps a notes file git does not track yet, and reports an empty summary without stamping it", async () => {
        const project = await createAcknowledgedProject();
        await writeFiles(project, {
            "src/new.ts": "export const rate = 1.2;\n",
        });
        await runCommand(project, ["update"]);
        const filePath = notesPath(project, "src/new.ts.yml");
        const text = (await readFile(filePath, "utf8")).replace(
            "summary:",
            "summary: The rates.",
        );
        await writeFile(filePath, text);

        expect(await runCommand(project, ["ack", "--all-edited"])).toEqual({
            exitCode: 0,
            stdout: [
                "codemap ack: 1 acknowledged, 1 not stamped.",
                "    src/new.ts (acknowledged)",
                "    src/new.ts#rate (empty summary, not stamped)",
                "",
            ].join("\n"),
            stderr: "",
        });
        expect(
            (await readFile(filePath, "utf8")).split("reviewed"),
        ).toHaveLength(2);
        expect(
            (await runCommand(project, ["ack", "src/new.ts#rate"])).exitCode,
        ).toBe(1);
    });

    it("ignores an edited note whose code is gone", async () => {
        const project = await createAcknowledgedProject();
        await rename(
            path.join(project, "src", "price.ts"),
            path.join(project, "src", "cost.ts"),
        );
        await editNotes(project, (text) => text.replaceAll("Filled.", "New."));

        expect(
            (await runCommand(project, ["ack", "--all-edited"])).stdout,
        ).toBe("codemap ack: 0 acknowledged, 0 not stamped.\n");
    });

    it("treats a committed notes file that was not YAML as new", async () => {
        const project = await createAcknowledgedProject();
        const text = await readFile(notesPath(project), "utf8");
        await writeFile(notesPath(project), "a: [\n");
        runGit(project, ["commit", "-q", "-a", "-m", "broken"]);
        await writeFile(notesPath(project), text);

        expect(
            (await runCommand(project, ["ack", "--all-edited"])).stdout,
        ).toContain("3 acknowledged");
    });

    it("stamps a named note nobody edited and says so, without git too", async () => {
        const project = await createAcknowledgedProject();
        await writeFiles(project, {
            "src/price.ts": priceSource.replaceAll("1.2", "1.25"),
        });
        expect(
            await runCommand(project, ["ack", withoutTax, withoutTax]),
        ).toEqual({
            exitCode: 0,
            stdout: `codemap ack: 1 acknowledged, 0 not stamped.\n    ${withoutTax} (acknowledged without edit)\n`,
            stderr: "",
        });
        expect((await buildAndCheck(project, ["check"])).stdout).not.toContain(
            withoutTax,
        );

        await rename(path.join(project, ".git"), path.join(project, ".gone"));
        expect((await runCommand(project, ["ack", withTax])).stdout).toContain(
            `${withTax} (acknowledged without edit)`,
        );

        const outside = await runCommand(project, ["ack", "--all-edited"]);
        expect(outside.exitCode).toBe(2);
        expect(outside.stderr).toContain("not a git repository");
    });

    it("writes nothing and exits 2 when a named id has no note", async () => {
        const project = await createAcknowledgedProject();
        const before = await readTree(project);
        expect(
            await runCommand(project, [
                "ack",
                withTax,
                "src/gone.ts",
                "dir:src",
            ]),
        ).toEqual({
            exitCode: 2,
            stdout: "",
            stderr: "codemap ack: no note on a file or declaration has this id, so nothing was stamped:\n    dir:src\n    src/gone.ts\n",
        });
        expect(await readTree(project)).toEqual(before);
    });

    it("does nothing in a repository without notes", async () => {
        const project = await createCliProject({ "src/price.ts": priceSource });
        runGit(project, ["init", "-q"]);
        expect(
            (await runCommand(project, ["ack", "--all-edited"])).stdout,
        ).toBe("codemap ack: 0 acknowledged, 0 not stamped.\n");
    });

    it.each([
        [[], "name the ids to stamp"],
        [["--all"], 'unexpected option "--all"'],
        [["--all-edited", "src/a.ts"], "takes no ids"],
    ])("exits 2 for the arguments %j", async (argv, message) => {
        const result = await runCommand(process.cwd(), ["ack", ...argv]);
        expect(result.exitCode).toBe(2);
        expect(result.stderr).toContain(message);
    });
});
