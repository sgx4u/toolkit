import path from "node:path";
import { describe, expect, it } from "vitest";
import {
    createCliProject,
    runCommand,
    writeFiles,
} from "../../../test/cli-project.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";

const sources = {
    "src/cart/total.ts": [
        "export type CartItem = { price: number };",
        "const RATE = 1.2;",
        "export function total(items: CartItem[]): number {",
        "    return items.length * RATE;",
        "}",
        "export class Cart {",
        "    static empty(): Cart { return new Cart(); }",
        "    private count = 0;",
        "    private add(amount: number): void { this.count += amount; }",
        "}",
        "",
    ].join("\n"),
    "src/main.ts": "const start = (): void => {};\n",
};

const notes = {
    "docs/graph/notes/_project.yml": [
        "schema: 1",
        "summary: A small shop.",
        "packages:",
        "    - id: pkg:demo",
        "      summary: The shop itself.",
        "",
    ].join("\n"),
    "docs/graph/notes/_folders/src/cart.yml": [
        "schema: 1",
        "summary: Adds up what a customer buys.",
        "",
    ].join("\n"),
    "docs/graph/notes/src/cart/total.ts.yml": [
        "schema: 1",
        "file:",
        "    summary: Works out the cart's total.",
        "nodes:",
        '    "src/cart/total.ts#total":',
        "        summary: >",
        "            Adds the prices",
        "            and the tax.",
        "        reviewed: { body: 000000000000 }",
        "",
    ].join("\n"),
};

async function outline(...argv: string[]) {
    const project = await createCliProject({ ...sources, ...notes });
    return runCommand(project, ["outline", ...argv]);
}

describe("codemap outline", () => {
    it("stops at packages and folders for the project", async () => {
        expect(await outline()).toEqual({
            exitCode: 0,
            stderr: "",
            stdout: [
                "codemap outline: project",
                "    A small shop.",
                "    pkg:demo: The shop itself.",
                "        src/ (needs attention: no note)",
                "            src/cart/: Adds up what a customer buys.",
                "                (1 entry hidden)",
                "            (1 entry hidden)",
                "",
            ].join("\n"),
        });
    });

    it("shows a folder's subfolders and files", async () => {
        const { stdout } = await outline("src");

        expect(stdout).toBe(
            [
                "codemap outline: src",
                "    (needs attention: no note)",
                "    src/cart/: Adds up what a customer buys.",
                "        (1 entry hidden)",
                "    src/main.ts (needs attention: no note)",
                "        (1 not exported hidden)",
                "",
            ].join("\n"),
        );
    });

    it("counts what a cut file hides", async () => {
        const { stdout } = await outline("src/cart");

        expect(stdout).toBe(
            [
                "codemap outline: src/cart",
                "    Adds up what a customer buys.",
                "    src/cart/total.ts: Works out the cart's total.",
                "        (3 entries hidden)",
                "        (1 not exported hidden)",
                "",
            ].join("\n"),
        );
    });

    it("lists every declaration of a named file, members under their class", async () => {
        const { stdout } = await outline("src/cart/total.ts");

        expect(stdout).toBe(
            [
                "codemap outline: src/cart/total.ts",
                "    Works out the cart's total.",
                "    CartItem  type, exported, :1",
                "        (needs attention: no note)",
                "    RATE: number  const, :2",
                "    total(items: CartItem[]): number  function, exported, :3",
                "        Adds the prices and the tax. (needs attention: body changed)",
                "    Cart  class, exported, :6",
                "        (needs attention: no note)",
                "        static empty(): Cart  method, exported, :7",
                "            (needs attention: no note)",
                "        private add(amount: number): void  method, exported, :9",
                "            (needs attention: no note)",
                "",
            ].join("\n"),
        );
    });

    it("goes as deep as --depth, with exported declarations only", async () => {
        const { stdout } = await outline("src", "--depth", "3");

        expect(stdout).toContain(
            "            total(items: CartItem[]): number  function, exported, :3\n",
        );
        expect(stdout).toContain("                (2 entries hidden)\n");
        expect(stdout).not.toContain("RATE");

        const shallow = await outline("--depth=1");
        expect(shallow.stdout).toContain(
            "    pkg:demo: The shop itself.\n        (1 entry hidden)\n",
        );
    });

    it("prints whole signatures and counts with --json", async () => {
        const long = `{ ${Array.from({ length: 5 }, (_, index) => `value${index}: number`).join("; ")} }`;
        const project = await createCliProject({
            "src/big.ts": `export function f(a: ${long}): void {}\n`,
        });

        const json = await runCommand(project, [
            "outline",
            "src/big.ts",
            "--json",
        ]);
        const plain = await runCommand(project, ["outline", "src/big.ts"]);

        expect(plain.stdout).toContain("…): void  function");
        const [file] = JSON.parse(json.stdout).entries;
        expect(file).toMatchObject({
            id: "src/big.ts",
            kind: "file",
            summary: "",
            attention: ["no note"],
            hidden: 0,
            notExported: 0,
        });
        expect(file.entries[0]).toMatchObject({
            id: "src/big.ts#f",
            kind: "function",
            line: 1,
            exported: true,
            entries: [],
        });
        expect(file.entries[0].signature).not.toContain("…");
        expect(file.entries[0].signature).toContain("value4: number");
    });

    it("resolves paths from the working folder", async () => {
        const project = await createCliProject(sources);
        const source = path.join(project, "src");
        const config = path.join(project, "docs/graph/codemap.config.json");

        for (const [name, title] of [
            [".", "src"],
            ["cart/", "src/cart"],
            ["cart\\total.ts", "src/cart/total.ts"],
            ["..", "project"],
        ] as const) {
            const { stdout } = await runCommand(source, [
                "outline",
                name,
                "--config",
                config,
            ]);
            expect(stdout.split("\n")[0]).toBe(`codemap outline: ${title}`);
        }
    });

    it("takes several targets, pkg:<id> included, each once", async () => {
        const { stdout } = await outline("pkg:demo", "src/main.ts", "pkg:demo");

        expect(stdout).toBe(
            [
                "codemap outline: pkg:demo",
                "    The shop itself.",
                "    src/ (needs attention: no note)",
                "        (2 entries hidden)",
                "",
                "codemap outline: src/main.ts",
                "    (needs attention: no note)",
                "    start(): void  function, :1",
                "",
            ].join("\n"),
        );
    });

    it("gives a default export its declared name", async () => {
        const project = await createCliProject({
            "src/button.ts": [
                "export default class Button {",
                "    get size(): number { return 1; }",
                "}",
                "",
            ].join("\n"),
        });

        const { stdout } = await runCommand(project, [
            "outline",
            "src/button.ts",
        ]);

        expect(stdout).toContain("    Button  class, exported, :1\n");
        expect(stdout).toContain(
            "        get size: number  method, exported, :2\n",
        );
    });

    it.each([
        [["--all"], 'unexpected argument "--all".'],
        [[""], 'unexpected argument "".'],
        [
            ["--depth"],
            '--depth must be a whole number of at least 1, received "".',
        ],
        [["--depth", "0"], 'received "0".'],
        [["--depth=1.5"], 'received "1.5".'],
        [["--depth", "1", "--depth", "2"], "--depth is given more than once."],
        [
            ["src/carts"],
            '"src/carts" matches no mapped file, folder or package. The closest: src/cart, ',
        ],
        [["docs"], '"docs" matches no mapped file, folder or package.'],
        [["pkg:none"], '"pkg:none" matches no mapped file'],
        [["src/cart/total.ts#total"], "matches no mapped file"],
    ])("exits 2 for %j", async (argv, message) => {
        const result = await outline(...argv);

        expect(result.exitCode).toBe(2);
        expect(result.stdout).toBe("");
        expect(result.stderr).toContain("codemap outline: ");
        expect(result.stderr).toContain(message);
    });
});

describe("codemap outline of several packages", () => {
    it("groups by package, and lists those under a folder", async () => {
        const project = await createTemporaryDirectory();
        const tsconfig = JSON.stringify({
            compilerOptions: { lib: ["ES2022"], types: [] },
            include: ["src"],
        });
        await writeFiles(project, {
            "docs/graph/codemap.config.json": JSON.stringify({
                schema: 1,
                root: "../..",
                tsconfig: "tsconfig.json",
                packages: [
                    { id: "pkg:web", name: "web", path: "packages/web" },
                    { id: "pkg:api", name: "api", path: "packages/api" },
                ],
                include: ["src/**/*.ts"],
                exclude: [],
                out: { facts: "facts", notes: "notes", view: "view" },
            }),
            "packages/api/tsconfig.json": tsconfig,
            "packages/api/src/a.ts": "export const a = 1;\n",
            "packages/web/tsconfig.json": tsconfig,
            "packages/web/src/b.ts": "export const b = 1;\n",
        });

        const all = await runCommand(project, ["outline"]);
        const folder = await runCommand(project, ["outline", "packages"]);
        const one = await runCommand(project, ["outline", "packages/web"]);

        expect(all.stdout).toContain(
            "    pkg:api\n        packages/api/src/ (needs attention: no note)\n",
        );
        expect(all.stdout.indexOf("pkg:api")).toBeLessThan(
            all.stdout.indexOf("pkg:web"),
        );
        expect(folder.stdout).toBe(
            [
                "codemap outline: packages",
                "    pkg:api",
                "        (1 entry hidden)",
                "    pkg:web",
                "        (1 entry hidden)",
                "",
            ].join("\n"),
        );
        expect(one.stdout.split("\n")[0]).toBe("codemap outline: pkg:web");
    });
});
