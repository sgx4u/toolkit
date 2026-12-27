import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { CliCommandType } from "../../cli/command-registry/command-registry.type.js";
import { CodemapConfigError } from "../../config/codemap-config-error/codemap-config-error.js";
import { loadConfig, runCli } from "../../index.js";
import { createProject } from "./create-project.js";

const registry = vi.hoisted((): CliCommandType[] => []);

vi.mock("../../cli/command-registry/command-registry.js", () => ({
    commandRegistry: registry,
}));

const shelf = fileURLToPath(
    new URL("../../../test/fixtures/shelf/", import.meta.url),
);
const shelfConfigPath = path.join(
    shelf,
    "docs",
    "graph",
    "codemap.config.json",
);
const temporary = mkdtempSync(path.join(tmpdir(), "codemap-project-"));

afterAll(() => {
    rmSync(temporary, { recursive: true, force: true });
});

describe("createProject", () => {
    it.each(["./nope.json", "./nope", "@nope/tsconfig/base.json"])(
        "refuses a tsconfig that extends the missing %s",
        async (base) => {
            const config = await loadConfig({ configPath: shelfConfigPath });
            const tsconfig = path.join(temporary, "extends.json");
            writeFileSync(tsconfig, JSON.stringify({ extends: base }));
            const sourcePackage = {
                id: "pkg:broken",
                name: "broken",
                path: "broken",
                directory: temporary,
                tsconfig,
            };

            expect(() => createProject({ config, sourcePackage })).toThrow(
                CodemapConfigError,
            );
        },
    );

    it("opens the Shelf fixture with its tsconfig, and the fixture compiles", async () => {
        const config = await loadConfig({ configPath: shelfConfigPath });
        const sourcePackage = config.packages[0];
        if (sourcePackage === undefined) {
            throw new Error("The Shelf config has one package.");
        }
        const project = createProject({ config, sourcePackage });

        expect(project.getCompilerOptions().jsx).toBeDefined();
        expect(
            project
                .getPreEmitDiagnostics()
                .map((diagnostic) => diagnostic.getMessageText()),
        ).toEqual([]);
    });

    it("names a missing tsconfig and makes the command exit 2", async () => {
        const config = await loadConfig({ configPath: shelfConfigPath });
        const missing = {
            ...config,
            packages: [
                {
                    id: "pkg:missing",
                    name: "missing",
                    path: "missing",
                    directory: path.join(temporary, "missing"),
                    tsconfig: path.join(temporary, "missing", "tsconfig.json"),
                },
            ],
        };
        const sourcePackage = missing.packages[0];
        if (sourcePackage === undefined) {
            throw new Error("One package is set above.");
        }

        expect(() => createProject({ config: missing, sourcePackage })).toThrow(
            CodemapConfigError,
        );

        registry.push({
            name: "update",
            description: "Reads the sources.",
            run: async () => {
                createProject({ config: missing, sourcePackage });
                return 0;
            },
        });
        let errorText = "";
        const code = await runCli({
            argv: ["update"],
            stdout: { write: () => undefined },
            stderr: {
                write: (text: string) => {
                    errorText += text;
                },
            },
            cwd: temporary,
        });

        expect(code).toBe(2);
        expect(errorText).toContain(
            `tsconfig: ${sourcePackage.tsconfig} does not exist for package pkg:missing`,
        );
    });

    it("rejects a tsconfig path that is a folder", async () => {
        const config = await loadConfig({ configPath: shelfConfigPath });
        const sourcePackage = {
            id: "pkg:folder",
            name: "folder",
            path: ".",
            directory: temporary,
            tsconfig: temporary,
        };

        expect(() => createProject({ config, sourcePackage })).toThrow(
            `${temporary} does not exist for package pkg:folder`,
        );
    });
});
