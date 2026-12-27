import {
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { CodemapConfigInputType } from "../../index.js";
import { CodemapConfigError } from "../codemap-config-error/codemap-config-error.js";
import { loadConfig } from "../../index.js";

const fixtures = fileURLToPath(
    new URL("../../../test/fixtures/config/", import.meta.url),
);
const temporary = mkdtempSync(path.join(tmpdir(), "codemap-config-"));

afterAll(() => {
    rmSync(temporary, { recursive: true, force: true });
});

function fixture(name: string): string {
    return path.join(fixtures, name);
}

function readFixture(name: string): CodemapConfigInputType {
    return JSON.parse(
        readFileSync(fixture(name), "utf8"),
    ) as CodemapConfigInputType;
}

/** Writes a config to `<temporary>/<folder>/docs/graph/codemap.config.json`. */
function writeRepositoryConfig(folder: string, config: unknown): string {
    const directory = path.join(temporary, folder, "docs", "graph");
    mkdirSync(directory, { recursive: true });
    const configPath = path.join(directory, "codemap.config.json");
    writeFileSync(configPath, JSON.stringify(config));
    return configPath;
}

async function loadError(
    options: Parameters<typeof loadConfig>[0],
): Promise<CodemapConfigError> {
    const error: unknown = await loadConfig(options).catch(
        (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(CodemapConfigError);
    return error as CodemapConfigError;
}

const defaults = {
    cycles: "warning",
    require: {
        summary: [
            "exported",
            "nest-route",
            "react-component",
            "next-page",
            "file",
            "folder",
        ],
    },
    staleness: { facts: "error", body: "warning" },
    prose: {
        maxSentenceLength: 140,
        forbid: ["`", "=>", ";", "{", "}", "if ("],
    },
    layout: { maxNodesPerLayer: 300 },
};

describe("loadConfig", () => {
    it("loads the Shelf config from the docs template", async () => {
        const configPath = fixture("shelf.codemap.config.json");
        const config = await loadConfig({ configPath });
        const root = path.resolve(fixtures, "../..");
        expect(config).toEqual({
            configPath,
            root,
            packages: [
                {
                    id: "pkg:shelf",
                    name: "shelf",
                    path: ".",
                    directory: root,
                    tsconfig: path.join(root, "tsconfig.json"),
                },
            ],
            include: ["src/**/*.ts", "src/**/*.tsx"],
            exclude: [
                "**/*.test.ts",
                "**/*.spec.ts",
                "**/*.stories.tsx",
                "**/generated/**",
            ],
            out: {
                facts: path.join(fixtures, "facts"),
                notes: path.join(fixtures, "notes"),
                view: path.join(fixtures, "view"),
            },
            ...defaults,
        });
    });

    it("fills the defaults a config leaves out", async () => {
        const config = await loadConfig({
            configPath: fixture("minimal.codemap.config.json"),
        });
        expect(config.require).toEqual(defaults.require);
        expect(config.staleness).toEqual(defaults.staleness);
        expect(config.prose).toEqual(defaults.prose);
        expect(config.layout).toEqual(defaults.layout);
    });

    it("fills a default inside a section that is partly set", async () => {
        const config = readFixture("minimal.codemap.config.json");
        config.staleness = { body: "error" };
        config.prose = { maxSentenceLength: 90 };
        const configPath = writeRepositoryConfig("partial", config);
        const loaded = await loadConfig({ configPath });

        expect(loaded.staleness).toEqual({ facts: "error", body: "error" });
        expect(loaded.prose).toEqual({
            maxSentenceLength: 90,
            forbid: defaults.prose.forbid,
        });
    });

    it("returns fresh default arrays on every load", async () => {
        const configPath = fixture("minimal.codemap.config.json");
        const first = await loadConfig({ configPath });
        first.require.summary.push("changed");
        const second = await loadConfig({ configPath });
        expect(second.require.summary).toEqual(defaults.require.summary);
    });

    it.each([
        [
            "invalid-schema-version.json",
            "schema: must be 1, the only config format version",
        ],
        ["invalid-package-id.json", 'packages[0].id: must start with "pkg:"'],
        ["invalid-missing-packages.json", "packages: is required"],
        ["invalid-unknown-key.json", "colour: is not a known key"],
        [
            "invalid-severity.json",
            'staleness.facts: must be "error" or "warning"',
        ],
    ])("rejects %s with the key path in the message", async (name, line) => {
        const configPath = fixture(name);
        const error = await loadError({ configPath });
        expect(error.message).toContain(`Config ${configPath} is invalid:\n`);
        expect(error.message).toContain(`  ${line}`);
        expect(error.configPath).toBe(configPath);
        expect(error.issues).toContainEqual({
            path: line.slice(0, line.indexOf(":")),
            message: line.slice(line.indexOf(":") + 2),
        });
    });

    it("lists every problem and names nested unknown keys and array items, unknown keys last in each object", async () => {
        const config = readFixture("shelf.codemap.config.json") as Record<
            string,
            unknown
        >;
        config.schema = 2;
        config.packages = [
            { id: "pkg:a", name: "a", path: "a" },
            { id: "pkg:", name: "", path: "b", extra: true },
        ];
        config.include = [];
        config.layout = { maxNodesPerLayer: 1.5 };
        config.prose = { maxSentenceLength: 0, forbids: [] };
        const configPath = writeRepositoryConfig("many", config);
        const error = await loadError({ configPath });

        expect(error.issues).toEqual([
            {
                path: "schema",
                message: "must be 1, the only config format version",
            },
            {
                path: "packages[1].id",
                message: 'must name the package after "pkg:"',
            },
            { path: "packages[1].name", message: "must not be empty" },
            { path: "packages[1].extra", message: "is not a known key" },
            { path: "include", message: "must list at least one glob" },
            {
                path: "prose.maxSentenceLength",
                message: "must be greater than 0",
            },
            { path: "prose.forbids", message: "is not a known key" },
            {
                path: "layout.maxNodesPerLayer",
                message: "must be a whole number",
            },
        ]);
    });

    it("needs a layer limit that every layer can keep", async () => {
        const config = readFixture("minimal.codemap.config.json");
        config.layout = { maxNodesPerLayer: 3 };
        const kept = await loadConfig({
            configPath: writeRepositoryConfig("limit-3", config),
        });
        expect(kept.layout).toEqual({ maxNodesPerLayer: 3 });

        config.layout = { maxNodesPerLayer: 2 };
        const error = await loadError({
            configPath: writeRepositoryConfig("limit-2", config),
        });
        expect(error.issues).toEqual([
            { path: "layout.maxNodesPerLayer", message: "must be at least 3" },
        ]);
    });

    it.each([
        ["an array", "[]"],
        ["a string", '"config"'],
        ["null", "null"],
    ])("rejects a file that holds %s", async (_label, text) => {
        const configPath = path.join(temporary, `not-object-${_label}.json`);
        writeFileSync(configPath, text);
        const error = await loadError({ configPath });
        expect(error.issues).toEqual([
            { path: "config", message: "must be a JSON object" },
        ]);
    });

    it("rejects a package path outside root", async () => {
        const config = readFixture("shelf.codemap.config.json");
        config.packages = [
            { id: "pkg:out", name: "out", path: "../elsewhere" },
        ];
        const configPath = writeRepositoryConfig("outside", config);
        const error = await loadError({ configPath });

        expect(error.issues).toEqual([
            { path: "packages[0].path", message: "must stay inside root" },
        ]);
    });

    it("accepts a package folder whose name starts with two dots", async () => {
        const config = readFixture("shelf.codemap.config.json");
        config.packages = [{ id: "pkg:dots", name: "dots", path: "..shared" }];
        const configPath = writeRepositoryConfig("dots", config);
        const loaded = await loadConfig({ configPath });
        expect(loaded.packages[0]?.path).toBe("..shared");
    });

    it("names the path of a missing file", async () => {
        const error = await loadError({
            configPath: "missing.json",
            cwd: temporary,
        });
        const missing = path.join(temporary, "missing.json");

        expect(error.message).toBe(
            `Cannot read config ${missing}: the file does not exist.`,
        );
        expect(error.issues).toEqual([]);
    });

    it("reports a file that cannot be read for another reason", async () => {
        const error = await loadError({ configPath: temporary });
        expect(error.message).toMatch(
            new RegExp(`^Cannot read config .+: E[A-Z]+\\.$`),
        );
    });

    it("names the path of a file that is not JSON", async () => {
        const configPath = path.join(temporary, "broken.json");
        writeFileSync(configPath, "{ not json");
        const error = await loadError({ configPath });
        expect(error.message).toMatch(
            new RegExp(`^Config .*broken\\.json is not valid JSON: `),
        );
    });

    describe("path resolution", () => {
        const monorepo = {
            schema: 1,
            root: "../..",
            tsconfig: "tsconfig.json",
            packages: [
                { id: "pkg:retry", name: "retry", path: "packages/retry" },
                { id: "pkg:root", name: "root", path: "." },
            ],
            include: ["src/**/*.ts"],
            exclude: [],
            out: { facts: "facts", notes: "notes", view: "../../site/view" },
        };

        it("resolves against the config file, whatever the working folder", async () => {
            const configPath = writeRepositoryConfig("repo", monorepo);
            const repository = path.join(temporary, "repo");
            const fromRepository = await loadConfig({
                configPath: "docs/graph/codemap.config.json",
                cwd: repository,
            });
            const fromElsewhere = await loadConfig({
                configPath: path.relative(fixtures, configPath),
                cwd: fixtures,
            });

            expect(fromElsewhere).toEqual(fromRepository);
            expect(fromRepository.root).toBe(repository);
            expect(fromRepository.packages).toEqual([
                {
                    id: "pkg:retry",
                    name: "retry",
                    path: "packages/retry",
                    directory: path.join(repository, "packages", "retry"),
                    tsconfig: path.join(
                        repository,
                        "packages",
                        "retry",
                        "tsconfig.json",
                    ),
                },
                {
                    id: "pkg:root",
                    name: "root",
                    path: ".",
                    directory: repository,
                    tsconfig: path.join(repository, "tsconfig.json"),
                },
            ]);
            expect(fromRepository.out).toEqual({
                facts: path.join(repository, "docs", "graph", "facts"),
                notes: path.join(repository, "docs", "graph", "notes"),
                view: path.join(repository, "site", "view"),
            });
        });

        it("reads Windows backslashes in config paths as slashes", async () => {
            const slashes = writeRepositoryConfig("slashes", monorepo);
            const backslashes = writeRepositoryConfig("backslashes", {
                ...monorepo,
                root: "..\\..",
                packages: [
                    { id: "pkg:retry", name: "retry", path: "packages\\retry" },
                    { id: "pkg:root", name: "root", path: "." },
                ],
                include: ["src\\**\\*.ts"],
                out: {
                    facts: "facts",
                    notes: "notes",
                    view: "..\\..\\site\\view",
                },
            });
            const fromSlashes = await loadConfig({ configPath: slashes });
            const fromBackslashes = await loadConfig({
                configPath: backslashes,
            });

            expect(fromBackslashes.packages[0]?.path).toBe("packages/retry");
            expect(fromBackslashes.include).toEqual(["src/**/*.ts"]);
            expect(
                path.relative(
                    path.join(temporary, "backslashes"),
                    fromBackslashes.out.view,
                ),
            ).toBe(
                path.relative(
                    path.join(temporary, "slashes"),
                    fromSlashes.out.view,
                ),
            );
            expect(
                path.relative(
                    fromBackslashes.root,
                    fromBackslashes.packages[0]?.tsconfig ?? "",
                ),
            ).toBe(path.join("packages", "retry", "tsconfig.json"));
        });

        it("reads a backslash config path given by the caller", async () => {
            writeRepositoryConfig("caller", monorepo);
            const config = await loadConfig({
                configPath: "caller\\docs\\graph\\codemap.config.json",
                cwd: temporary,
            });

            expect(config.root).toBe(path.join(temporary, "caller"));
        });

        it("defaults to docs/graph/codemap.config.json in the process folder", async () => {
            writeRepositoryConfig("default", monorepo);
            vi.spyOn(process, "cwd").mockReturnValue(
                path.join(temporary, "default"),
            );
            try {
                const config = await loadConfig();
                expect(config.configPath).toBe(
                    path.join(
                        temporary,
                        "default",
                        "docs",
                        "graph",
                        "codemap.config.json",
                    ),
                );
            } finally {
                vi.restoreAllMocks();
            }
        });
    });

    it("rejects two packages with one id", async () => {
        const config = readFixture("shelf.codemap.config.json");
        config.packages = [
            { id: "pkg:x", name: "one", path: "one" },
            { id: "pkg:x", name: "two", path: "two" },
        ];
        const error = await loadError({
            configPath: writeRepositoryConfig("same-id", config),
        });

        expect(error.issues).toEqual([
            {
                path: "packages[1].id",
                message: 'must be unique, "pkg:x" is already used',
            },
        ]);
    });
});
