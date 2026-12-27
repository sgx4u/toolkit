import { describe, expect, it } from "vitest";
import { createCliProject, runCommand } from "../../../test/cli-project.js";

const sources = {
    "src/price.ts": [
        "export type Money = number;",
        "export function withTax(price: Money): Money {",
        "    return price * 1.2;",
        "}",
        "",
    ].join("\n"),
    "src/cart.ts": [
        'import { withTax } from "./price";',
        "export function total(prices: number[]): number {",
        "    return prices.reduce((sum, price) => sum + withTax(price), 0);",
        "}",
        "export class Cart {",
        "    add(): number { return total([1]); }",
        "}",
        "",
    ].join("\n"),
};

const notes = {
    "docs/graph/notes/src/price.ts.yml": [
        "schema: 1",
        "file:",
        "    summary: Prices with tax.",
        "nodes:",
        '    "src/price.ts#withTax":',
        "        summary: Adds the tax to a price.",
        "        inputs:",
        "            price: The net price.",
        "        outputs: The price to pay.",
        "        rules:",
        "            - Zero stays zero.",
        "        reviewed: { body: 000000000000 }",
        "",
    ].join("\n"),
};

describe("codemap show", () => {
    it("prints a node, its note, what it uses and what uses it", async () => {
        const project = await createCliProject({ ...sources, ...notes });

        expect(
            await runCommand(project, ["show", "src/price.ts#withTax"]),
        ).toEqual({
            exitCode: 0,
            stderr: "",
            stdout: [
                "codemap show: src/price.ts#withTax",
                "    function, exported",
                "    src/price.ts:2",
                "    Summary: Adds the tax to a price.",
                "    Rules:",
                "        Zero stays zero.",
                "    Inputs:",
                "        price: The net price.",
                "    Outputs: The price to pay.",
                "    Note needs attention: body changed",
                "    Uses (0):",
                "    Used by (1):",
                "        src/cart.ts#total (function, calls)",
                "",
            ].join("\n"),
        });
    });

    it("prints a note written over several lines on one", async () => {
        const project = await createCliProject({
            ...sources,
            "docs/graph/notes/src/price.ts.yml": [
                "schema: 1",
                "nodes:",
                '    "src/price.ts#withTax":',
                "        summary: >",
                "            Adds the tax",
                "            to a price.",
                "        outputs: |",
                "            The price",
                "            to pay.",
                "",
            ].join("\n"),
        });

        const { stdout } = await runCommand(project, [
            "show",
            "src/price.ts#withTax",
        ]);

        expect(stdout).toContain(
            "    Summary: Adds the tax to a price.\n    Outputs: The price to pay.\n",
        );
    });

    it("counts a file with what it declares", async () => {
        const project = await createCliProject(sources);

        const result = await runCommand(project, ["show", "src/cart.ts"]);

        expect(result.stdout).toContain(
            [
                "    Uses (2):",
                "        src/price.ts (file, imports)",
                "        src/price.ts#withTax (function, calls)",
                "    Used by (0):",
            ].join("\n"),
        );
        expect(result.stdout).toContain("Note needs attention: no note");
    });

    it("prints JSON with --json, the importers of a type's file included", async () => {
        const project = await createCliProject(sources);

        const result = await runCommand(project, [
            "show",
            "--json",
            "src/price.ts#Money",
        ]);

        expect(JSON.parse(result.stdout)).toEqual({
            id: "src/price.ts#Money",
            kind: "type",
            file: "src/price.ts",
            line: 1,
            exported: true,
            note: null,
            attention: ["no note"],
            uses: [],
            usedBy: [{ id: "src/cart.ts", rel: "imports", kind: "file" }],
        });
    });

    it("says nothing about a note a node does not need", async () => {
        const project = await createCliProject(sources, {
            require: { summary: [] },
        });

        const result = await runCommand(project, [
            "show",
            "src/cart.ts#Cart.add",
        ]);

        expect(result.stdout).toContain("    method, exported\n");
        expect(result.stdout).toContain("    Note: none\n");
    });

    it.each([
        [["show"], "it takes one id or file path."],
        [["show", "a", "b"], "it takes one id or file path."],
        [["show", "--all"], 'unexpected argument "--all". It takes --json.'],
        [
            ["show", "withTax"],
            'unknown name "withTax". The closest ids: src/price.ts#withTax, ',
        ],
    ])("exits 2 for %j", async (argv, message) => {
        const project = await createCliProject(sources);

        const result = await runCommand(project, argv);

        expect(result.exitCode).toBe(2);
        expect(result.stdout).toBe("");
        expect(result.stderr).toContain(`codemap show: ${message}`);
    });

    it("exits 2 when include matches no source file", async () => {
        const project = await createCliProject({ "src/readme.md": "" });

        const result = await runCommand(project, ["show", "x"]);

        expect(result.exitCode).toBe(2);
        expect(result.stderr).toContain(
            "include: matches no source file in any package",
        );
    });
});

describe("codemap show of a default export", () => {
    it("finds it, and its members, by the declared name", async () => {
        const project = await createCliProject({
            "src/button.ts": [
                "class Button {",
                "    render(): string { return ''; }",
                "}",
                "export default Button;",
                "",
            ].join("\n"),
        });

        for (const [name, id] of [
            ["src/button.ts#Button", "src/button.ts#default"],
            ["src/button.ts#Button.render", "src/button.ts#default.render"],
        ] as const) {
            const { exitCode, stdout } = await runCommand(project, [
                "show",
                name,
            ]);
            expect(exitCode).toBe(0);
            expect(stdout.split("\n")[0]).toBe(`codemap show: ${id}`);
        }
    });
});
